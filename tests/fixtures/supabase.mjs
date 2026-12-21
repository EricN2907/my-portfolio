// Isolated browser-test service. Never imported by application code or deployed.
import http from "node:http";
import { randomUUID } from "node:crypto";
const owner = "11111111-1111-4111-8111-111111111111";
const tables = {
  site_state: [{ published_version: null }],
  content_versions: [],
  contacts: [],
  outbox: [],
  audit_log: [],
  assets: [],
  version_assets: [],
};
const now = () => new Date().toISOString();
const audit = (action, id) =>
  tables.audit_log.unshift({
    id: tables.audit_log.length + 1,
    action,
    target_id: id,
    created_at: now(),
    actor_id: owner,
  });
function rpc(name, p) {
  if (name === "save_version") {
    const id = randomUUID(),
      content = p.p_restore
        ? tables.content_versions.find((v) => v.id === p.p_restore).content
        : p.p_content;
    tables.content_versions.unshift({
      id,
      content,
      created_at: now(),
      restored_from: p.p_restore ?? null,
    });
    audit("content.saved", id);
    return id;
  }
  if (name === "publish_version") {
    tables.site_state[0].published_version = p.p_version;
    audit("content.published", p.p_version);
    return null;
  }
  if (name === "accept_contact") {
    const old = tables.contacts.find((c) => c.request_id === p.p_request);
    if (old) return old.id;
    const id = randomUUID();
    tables.contacts.unshift({
      id,
      request_id: p.p_request,
      name: p.p_name,
      email: p.p_email,
      message: p.p_message,
      status: "new",
      spam: false,
      archived: false,
      created_at: now(),
    });
    tables.outbox.push({
      id: randomUUID(),
      contact_id: id,
      request_id: p.p_request,
      kind: "notification",
      recipient: p.p_recipient,
      reply_to: p.p_email,
      subject: "Portfolio: new contact",
      body: p.p_message,
      state: "queued",
      retry_of: null,
      created_at: now(),
      updated_at: now(),
    });
    audit("contact.received", id);
    return id;
  }
  if (name === "claim_mail") {
    const row = tables.outbox.find(
      (m) => m.id === p.p_id && m.state === "queued",
    );
    if (!row) return [];
    row.state = "sending";
    return [row];
  }
  if (name === "finish_mail") {
    const row = tables.outbox.find((m) => m.id === p.p_id);
    row.state = p.p_state;
    row.error_code = p.p_error;
    return null;
  }
  if (name === "update_contact") {
    const c = tables.contacts.find((c) => c.id === p.p_id);
    Object.assign(c, {
      status: p.p_status,
      spam: p.p_spam,
      archived: p.p_archived,
    });
    audit("contact.updated", c.id);
    return null;
  }
  if (name === "create_reply") {
    const c = tables.contacts.find((c) => c.id === p.p_contact),
      id = randomUUID();
    tables.outbox.unshift({
      id,
      contact_id: c.id,
      request_id: p.p_request,
      kind: "reply",
      recipient: c.email,
      reply_to: p.p_reply_to,
      subject: "Re: Portfolio contact",
      body: p.p_body,
      state: "queued",
      retry_of: p.p_retry,
      created_at: now(),
      updated_at: now(),
    });
    audit("mail.created", id);
    return id;
  }
  return null;
}
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, "http://127.0.0.1:55441");
  let raw = "";
  for await (const chunk of req) raw += chunk;
  let body;
  try {
    body = raw ? JSON.parse(raw) : null;
  } catch {
    body = null;
  }
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:3014");
  const send = (data, status = 200) => {
    res.statusCode = status;
    res.end(JSON.stringify(data));
  };
  if (u.pathname === "/health") return send({ ok: true });
  if (u.pathname === "/auth/v1/user") {
    try {
      const jwt = req.headers.authorization?.split(" ")[1];
      const data = JSON.parse(
        Buffer.from(jwt.split(".")[1], "base64url").toString(),
      );
      return send({
        id: data.sub,
        aud: "authenticated",
        role: "authenticated",
        email: "owner@example.com",
        identities: [
          {
            id: "test-identity",
            user_id: data.sub,
            provider: "github",
            identity_data: { sub: data.sub === owner ? "136496226" : "wrong" },
          },
        ],
        user_metadata: {},
        app_metadata: { provider: "github", providers: ["github"] },
        created_at: now(),
      });
    } catch {
      return send({ message: "unauthorized" }, 401);
    }
  }
  if (u.pathname.startsWith("/rest/v1/rpc/"))
    return send(rpc(u.pathname.split("/").pop(), body));
  if (u.pathname.startsWith("/rest/v1/")) {
    const name = u.pathname.split("/").pop();
    let rows = [...(tables[name] ?? [])];
    for (const [key, value] of u.searchParams) {
      if (["select", "order", "limit", "offset"].includes(key)) continue;
      const dot = value.indexOf("."),
        op = value.slice(0, dot),
        target = value.slice(dot + 1);
      rows = rows.filter((r) =>
        op === "eq"
          ? String(r[key]) === target
          : op === "is"
            ? target === "null"
              ? r[key] == null
              : String(r[key]) === target
            : op === "in"
              ? target.slice(1, -1).split(",").includes(r[key])
              : true,
      );
    }
    if (req.method === "PATCH") {
      rows.forEach((r) => Object.assign(r, body));
      return send(null);
    }
    const total = rows.length;
    const offset = Number(u.searchParams.get("offset") || 0),
      limit = Number(u.searchParams.get("limit") || 1000);
    rows = rows.slice(offset, offset + limit);
    res.setHeader(
      "Content-Range",
      `0-${Math.max(0, rows.length - 1)}/${total}`,
    );
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    if (req.headers.accept?.includes("vnd.pgrst.object+json"))
      return rows.length === 1
        ? send(rows[0])
        : send({ code: "PGRST116" }, 406);
    return send(rows);
  }
  send({ error: "test_endpoint_not_implemented" }, 404);
});
server.listen(55441, "127.0.0.1");
