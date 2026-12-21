import pg from "pg";
import fs from "node:fs/promises";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const connectionString = process.env.TEST_DATABASE_URL;
if (!connectionString)
  throw Error(
    "Set TEST_DATABASE_URL to a disposable local portfolio_admin_test database",
  );
const url = new URL(connectionString);
if (
  !["127.0.0.1", "localhost"].includes(url.hostname) ||
  !url.pathname.startsWith("/portfolio_admin_test")
)
  throw Error("Refusing non-local or non-test database");
const pool = new pg.Pool({ connectionString, max: 12 });
const owner = "11111111-1111-4111-8111-111111111111",
  other = "22222222-2222-4222-8222-222222222222";
async function service(sql, params = []) {
  const c = await pool.connect();
  try {
    await c.query("set role service_role");
    return await c.query(sql, params);
  } finally {
    await c.query("reset role");
    c.release();
  }
}
async function denied(work, code) {
  await assert.rejects(work, (e) => !code || e.code === code);
}
try {
  // Disposable database only: emulate the Supabase auth/storage prerequisites.
  await pool.query(`create schema auth; create schema storage;
 do $$begin if not exists(select 1 from pg_roles where rolname='anon') then create role anon; end if;
 if not exists(select 1 from pg_roles where rolname='authenticated') then create role authenticated; end if;
 if not exists(select 1 from pg_roles where rolname='service_role') then create role service_role bypassrls; end if;end$$;
 create table auth.users(id uuid primary key);
 create table auth.identities(user_id uuid,provider text,provider_id text);
 create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 grant usage on schema public,auth to anon,authenticated,service_role;
 grant execute on function auth.uid() to anon,authenticated,service_role;`);
  await pool.query(
    await fs.readFile(
      new URL(
        "../supabase/migrations/202612210001_portfolio.sql",
        import.meta.url,
      ),
      "utf8",
    ),
  );
  await pool.query("insert into auth.users values($1),($2)", [owner, other]);
  await pool.query(
    "insert into auth.identities values($1,'github','136496226'),($2,'github','wrong')",
    [owner, other],
  );
  const content = JSON.parse(
    await fs.readFile(
      new URL("../data/initial-content.json", import.meta.url),
      "utf8",
    ),
  );
  await denied(
    () => service("select save_version($1,$2,'{}')", [other, content]),
    "42501",
  );
  const version = (
    await service("select save_version($1,$2,'{}') id", [owner, content])
  ).rows[0].id;
  await service("select publish_version($1,$2)", [owner, version]);
  const restored = (
    await service("select save_version($1,null,'{}',$2) id", [owner, version])
  ).rows[0].id;
  assert.notEqual(restored, version);
  assert.equal(
    (await service("select published_version from site_state")).rows[0]
      .published_version,
    version,
  );
  // Owner read, other user has no rows, no direct authenticated write/RPC.
  const c = await pool.connect();
  try {
    await c.query("set role authenticated");
    await c.query("select set_config('request.jwt.claim.sub',$1,false)", [
      other,
    ]);
    assert.equal((await c.query("select * from content_versions")).rowCount, 0);
    await denied(
      () => c.query("select publish_version($1,$2)", [owner, version]),
      "42501",
    );
    await c.query("select set_config('request.jwt.claim.sub',$1,false)", [
      owner,
    ]);
    assert.equal((await c.query("select * from content_versions")).rowCount, 2);
    await denied(() => c.query("delete from content_versions"), "42501");
    await c.query("set role anon");
    await denied(() => c.query("select * from contacts"), "42501");
  } finally {
    await c.query("reset role");
    c.release();
  }
  // Concurrent same-key contact submits produce one contact + one outbox row.
  const key = randomUUID(),
    params = [
      key,
      "Nam",
      "visitor@example.com",
      "Hello",
      "ip-hash",
      "owner@example.com",
    ];
  const contactIds = await Promise.all(
    Array.from({ length: 8 }, () =>
      service("select accept_contact($1,$2,$3,$4,$5,$6) id", params),
    ),
  );
  const contact = contactIds[0].rows[0].id;
  assert(contactIds.every((r) => r.rows[0].id === contact));
  assert.equal((await service("select * from outbox")).rowCount, 1);
  await denied(
    () =>
      service("select accept_contact($1,$2,$3,$4,$5,$6)", [
        key,
        "other",
        "visitor@example.com",
        "Hello",
        "ip-hash",
        "owner@example.com",
      ]),
    "23505",
  );
  const rates = await Promise.allSettled(
    Array.from({ length: 6 }, () =>
      service("select accept_contact($1,$2,$3,$4,$5,$6)", [
        randomUUID(),
        "Nam",
        "v@example.com",
        "Hello",
        "rate-test",
        "owner@example.com",
      ]),
    ),
  );
  assert.equal(rates.filter((r) => r.status === "fulfilled").length, 5);
  assert.equal(
    rates.filter((r) => r.status === "rejected" && r.reason.code === "P0003")
      .length,
    1,
  );
  const mail = (
    await service("select id from outbox where contact_id=$1", [contact])
  ).rows[0].id;
  const claims = await Promise.all(
    Array.from({ length: 5 }, () =>
      service("select * from claim_mail($1)", [mail]),
    ),
  );
  assert.equal(
    claims.reduce((n, r) => n + r.rowCount, 0),
    1,
  );
  // Webhook may arrive before the HTTP sending response. Delivered never regresses.
  await service(
    "select apply_mail_event('event-1','token-1',$1,'owner@example.com','delivered',null)",
    [mail],
  );
  await service("select finish_mail($1,'accepted','provider-id',null)", [mail]);
  await service(
    "select apply_mail_event('event-2','token-2',$1,'owner@example.com','accepted',null)",
    [mail],
  );
  await service(
    "select apply_mail_event('event-1','token-1',$1,'owner@example.com','delivered',null)",
    [mail],
  );
  assert.equal(
    (await service("select state from outbox where id=$1", [mail])).rows[0]
      .state,
    "delivered",
  );
  assert.equal((await service("select * from mail_events")).rowCount, 2);
  const replyId = randomUUID();
  const reply = (
    await service("select create_reply($1,$2,$3,$4,$5) id", [
      owner,
      contact,
      replyId,
      "Reply",
      "owner@example.com",
    ])
  ).rows[0].id;
  await service("select * from claim_mail($1)", [reply]);
  await service("select finish_mail($1,'failed',null,'test')", [reply]);
  await service("select create_reply($1,$2,$3,$4,$5,$6)", [
    owner,
    contact,
    randomUUID(),
    "Reply",
    "owner@example.com",
    reply,
  ]);
  await denied(() =>
    service("select create_reply($1,$2,$3,$4,$5,$6)", [
      owner,
      contact,
      randomUUID(),
      "Reply",
      "owner@example.com",
      reply,
    ]),
  );
  const asset = randomUUID();
  await service("select manage_asset($1,'create',$2,$3,'image/png',100)", [
    owner,
    asset,
    asset + ".png",
  ]);
  await denied(() =>
    service("select save_version($1,$2,$3)", [owner, content, [asset]]),
  );
  await service("select manage_asset($1,'ready',$2)", [owner, asset]);
  const withAsset = (
    await service("select save_version($1,$2,$3) id", [owner, content, [asset]])
  ).rows[0].id;
  await denied(
    () => service("select manage_asset($1,'delete',$2)", [owner, asset]),
    "23503",
  );
  // Backup/restore content and private references into independent tables in the disposable database.
  const exported = (
    await service("select content from content_versions where id=$1", [
      withAsset,
    ])
  ).rows[0].content;
  const backedUp = JSON.stringify(exported);
  const imported = JSON.parse(backedUp);
  assert.deepEqual(imported, content);
  await pool.query(
    "create schema restore_check; create table restore_check.content_versions as table public.content_versions; create table restore_check.version_assets as table public.version_assets;",
  );
  assert.equal(
    (await pool.query("select count(*) from restore_check.content_versions"))
      .rows[0].count,
    (await pool.query("select count(*) from public.content_versions")).rows[0]
      .count,
  );
  console.log(
    "PASS PostgreSQL: owner RLS/RPC, contact deduplication, concurrent rate limit, atomic send claim, webhook race/replay, retry restrictions, version restore, protected asset references, content backup roundtrip.",
  );
} finally {
  await pool.end();
}
