import "server-only";
import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { sessionClient } from "./supabase";
import { configured, siteOrigin } from "./env";
import { isOwner } from "../security";
export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
  ) {
    super(code);
  }
}
export async function requireOwner() {
  if (!configured()) throw new HttpError(503, "setup_required");
  const client = await sessionClient();
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) throw new HttpError(401, "login_required");
  if (!isOwner(user)) throw new HttpError(403, "forbidden");
  return { user, client };
}
export function sameOrigin(request: Request) {
  if (request.headers.get("origin") !== siteOrigin())
    throw new HttpError(403, "origin_rejected");
}
export async function readText(
  request: Request,
  max = 262144,
): Promise<string> {
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    throw new HttpError(415, "json_required");
  const reader = request.body?.getReader();
  if (!reader) throw new HttpError(400, "empty_request");
  let size = 0;
  const chunks: Uint8Array[] = [];
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > max) {
      await reader.cancel();
      throw new HttpError(413, "request_too_large");
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString("utf8");
}
export async function readJson(
  request: Request,
  max = 262144,
): Promise<unknown> {
  const raw = await readText(request, max);
  try {
    return JSON.parse(raw);
  } catch {
    throw new HttpError(400, "invalid_json");
  }
}
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}
export async function endpoint(work: () => Promise<Response>) {
  try {
    return await work();
  } catch (e) {
    if (e instanceof HttpError) return json({ error: e.code }, e.status);
    if (e instanceof ZodError)
      return json(
        {
          error: "invalid_input",
          fields: e.issues.map((i) => i.path.join(".")),
        },
        400,
      );
    const code = (e as { code?: string })?.code;
    if (code === "P0003") return json({ error: "rate_limited" }, 429);
    if (code === "23505") return json({ error: "request_conflict" }, 409);
    if (code === "23503") return json({ error: "asset_in_use" }, 409);
    console.error("portfolio.operation_failed", {
      code: code && /^[0-9A-Z]{5}$/.test(code) ? code : "internal",
    });
    return json({ error: "operation_unavailable" }, 503);
  }
}
