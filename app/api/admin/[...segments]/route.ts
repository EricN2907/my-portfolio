import { z } from "zod";
import { revalidateTag } from "next/cache";
import { randomUUID } from "node:crypto";
import { contentSchema, assetReferences, replySchema } from "@/lib/models";
import { validateFile } from "@/lib/security";
import { db, rpc } from "@/lib/server/supabase";
import {
  requireOwner,
  endpoint,
  readJson,
  json,
  sameOrigin,
  HttpError,
} from "@/lib/server/http";
import { inbox } from "@/lib/server/env";
import { sendMail } from "@/lib/server/mail";
export const runtime = "nodejs";
type Context = { params: Promise<{ segments: string[] }> };
const uuid = (value: string) => z.uuid().parse(value);
async function query<T>(promise: PromiseLike<{ data: T; error: unknown }>) {
  const { data, error } = await promise;
  if (error) throw Error("database_read_failed");
  return data;
}
export async function GET(request: Request, context: Context) {
  return endpoint(async () => {
    await requireOwner();
    const { segments: s } = await context.params,
      client = db(),
      url = new URL(request.url);
    const page = Math.max(
      0,
      Math.min(10000, Number(url.searchParams.get("page")) || 0),
    );
    if (s[0] === "content")
      return json({
        versions: await query(
          client
            .from("content_versions")
            .select("id,content,restored_from,created_at")
            .order("created_at", { ascending: false })
            .range(page * 20, page * 20 + 19),
        ),
        state: await query(
          client.from("site_state").select("published_version").single(),
        ),
      });
    if (s[0] === "contacts" && s[1]) {
      const id = uuid(s[1]);
      return json({
        contact: await query(
          client.from("contacts").select("*").eq("id", id).single(),
        ),
        mail: await query(
          client
            .from("outbox")
            .select("*")
            .eq("contact_id", id)
            .order("created_at", { ascending: false })
            .limit(100),
        ),
      });
    }
    if (s[0] === "contacts") {
      let q = client
        .from("contacts")
        .select("*")
        .order("created_at", { ascending: false });
      const filter = url.searchParams.get("filter");
      if (filter === "spam") q = q.eq("spam", true);
      else if (filter === "archived") q = q.eq("archived", true);
      else q = q.eq("spam", false).eq("archived", false);
      return json(await query(q.range(page * 30, page * 30 + 29)));
    }
    if (s[0] === "assets")
      return json(
        await query(
          client
            .from("assets")
            .select("*")
            .order("created_at", { ascending: false })
            .range(page * 30, page * 30 + 29),
        ),
      );
    if (s[0] === "audit")
      return json(
        await query(
          client
            .from("audit_log")
            .select("*")
            .order("created_at", { ascending: false })
            .range(page * 50, page * 50 + 49),
        ),
      );
    if (s[0] === "mail") {
      // Stale claimed messages are uncertain; do not silently resend them.
      const { error } = await client
        .from("outbox")
        .update({ state: "unknown", error_code: "interrupted" })
        .eq("state", "sending")
        .lt("updated_at", new Date(Date.now() - 120000).toISOString());
      if (error) throw Error("database_update_failed");
      return json(
        await query(
          client
            .from("outbox")
            .select(
              "id,contact_id,kind,recipient,subject,state,error_code,retry_of,created_at",
            )
            .order("created_at", { ascending: false })
            .range(page * 30, page * 30 + 29),
        ),
      );
    }
    if (s[0] === "dashboard") {
      const [contacts, failed, unknown, recent] = await Promise.all([
        client
          .from("contacts")
          .select("id", { count: "exact", head: true })
          .eq("status", "new")
          .eq("spam", false)
          .eq("archived", false),
        client
          .from("outbox")
          .select("id", { count: "exact", head: true })
          .eq("state", "failed"),
        client
          .from("outbox")
          .select("id", { count: "exact", head: true })
          .in("state", ["unknown", "queued"]),
        client
          .from("audit_log")
          .select("*")
          .order("created_at", { ascending: false })
          .limit(10),
      ]);
      if ([contacts, failed, unknown, recent].some((x) => x.error))
        throw Error("dashboard_unavailable");
      return json({
        newContacts: contacts.count,
        failedMail: failed.count,
        needsReview: unknown.count,
        recent: recent.data,
      });
    }
    throw new HttpError(404, "not_found");
  });
}
export async function POST(request: Request, context: Context) {
  return endpoint(async () => {
    const { user } = await requireOwner();
    sameOrigin(request);
    const { segments: s } = await context.params;
    const input = await readJson(request);
    const actor = user.id;
    if (s[0] === "content") {
      if (s[1] === "publish") {
        const { id } = z.object({ id: z.uuid() }).strict().parse(input);
        await rpc("publish_version", { p_actor: actor, p_version: id });
        revalidateTag("portfolio-content", { expire: 0 });
        return json({ published: true });
      }
      if (s[1] === "restore") {
        const { id } = z.object({ id: z.uuid() }).strict().parse(input);
        const version = await rpc("save_version", {
          p_actor: actor,
          p_restore: id,
          p_content: null,
          p_assets: [],
        });
        return json({ id: version });
      }
      const content = contentSchema.parse(input);
      const id = await rpc("save_version", {
        p_actor: actor,
        p_content: content,
        p_assets: assetReferences(content),
      });
      return json({ id }, 201);
    }
    if (s[0] === "contacts" && s[1]) {
      const id = uuid(s[1]);
      if (s[2] === "reply") {
        const data = replySchema.parse(input);
        const mail = await rpc<string>("create_reply", {
          p_actor: actor,
          p_contact: id,
          p_request: data.requestId,
          p_body: data.body,
          p_reply_to: inbox(),
          p_retry: data.retryOf ?? null,
        });
        await sendMail(mail);
        return json({ id: mail });
      }
      const data = z
        .object({
          status: z.enum(["new", "processing", "resolved"]),
          spam: z.boolean(),
          archived: z.boolean(),
        })
        .strict()
        .parse(input);
      await rpc("update_contact", {
        p_actor: actor,
        p_id: id,
        p_status: data.status,
        p_spam: data.spam,
        p_archived: data.archived,
      });
      return json({ updated: true });
    }
    if (s[0] === "mail" && s[1]) {
      const id = uuid(s[1]);
      if (s[2] === "retry") {
        const data = z.object({ requestId: z.uuid() }).strict().parse(input);
        const retry = await rpc<string>("retry_notification", {
          p_actor: actor,
          p_id: id,
          p_request: data.requestId,
        });
        await sendMail(retry);
        return json({ id: retry });
      }
      // Explicitly send a queued record. claim_mail guarantees only one request wins.
      if (s[2] === "send") {
        await sendMail(id);
        return json({ checked: true });
      }
    }
    if (s[0] === "assets") {
      if (s[1] === "prepare") {
        const data = z
          .object({
            mime: z.enum([
              "image/jpeg",
              "image/png",
              "image/webp",
              "application/pdf",
            ]),
            size: z.number().int().positive().max(10485760),
          })
          .strict()
          .parse(input);
        if (data.mime !== "application/pdf" && data.size > 5242880)
          throw new HttpError(400, "image_too_large");
        const id = randomUUID(),
          ext = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp",
            "application/pdf": "pdf",
          }[data.mime],
          path = `${id}.${ext}`;
        await rpc("manage_asset", {
          p_actor: actor,
          p_action: "create",
          p_id: id,
          p_path: path,
          p_mime: data.mime,
          p_size: data.size,
        });
        const { data: upload, error } = await db()
          .storage.from("portfolio-private")
          .createSignedUploadUrl(path, { upsert: false });
        if (error) throw Error("upload_unavailable");
        return json({ id, path, token: upload.token });
      }
      const id = uuid(s[1]);
      const asset = await query(
        db().from("assets").select("*").eq("id", id).single(),
      );
      if (s[2] === "complete") {
        const { data: blob, error } = await db()
          .storage.from("portfolio-private")
          .download(asset.path);
        if (error || !blob) throw new HttpError(400, "upload_missing");
        const buffer = Buffer.from(await blob.arrayBuffer());
        if (buffer.length !== asset.size)
          throw new HttpError(400, "size_mismatch");
        try {
          await validateFile(buffer, asset.mime);
        } catch {
          throw new HttpError(400, "invalid_file");
        }
        await rpc("manage_asset", {
          p_actor: actor,
          p_action: "ready",
          p_id: id,
        });
        return json({ url: `/api/media/${id}` });
      }
      if (s[2] === "delete") {
        await rpc("manage_asset", {
          p_actor: actor,
          p_action: "delete",
          p_id: id,
        });
        const { error } = await db()
          .storage.from("portfolio-private")
          .remove([asset.path]);
        if (error) console.error("portfolio.orphaned_storage_object", { id });
        return json({ deleted: true });
      }
    }
    throw new HttpError(404, "not_found");
  });
}
