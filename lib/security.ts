import { createHmac, timingSafeEqual } from "node:crypto";
import type { MailState } from "./models";
export const OWNER_GITHUB_ID = "136496226";
export function isOwner(
  user: {
    identities?: {
      provider: string;
      provider_id?: string;
      identity_data?: Record<string, unknown>;
    }[];
    user_metadata?: unknown;
  } | null,
): boolean {
  return !!user?.identities?.some(
    (i) =>
      i.provider === "github" &&
      String(i.provider_id ?? i.identity_data?.sub ?? "") === OWNER_GITHUB_ID,
  );
}
export function verifyWebhook(
  value: unknown,
  key: string,
  now = Date.now(),
): boolean {
  if (!key || !value || typeof value !== "object") return false;
  const { timestamp, token, signature } = value as Record<string, unknown>;
  if (
    typeof timestamp !== "string" ||
    !/^\d+$/.test(timestamp) ||
    typeof token !== "string" ||
    token.length < 20 ||
    token.length > 256 ||
    typeof signature !== "string" ||
    !/^[a-f0-9]{64}$/i.test(signature)
  )
    return false;
  if (Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  const expected = createHmac("sha256", key)
    .update(timestamp + token)
    .digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
export function nextMailState(
  current: MailState,
  event: string,
  severity?: string,
): MailState {
  if (current === "delivered") return current;
  if (event === "delivered") return "delivered";
  if (event === "failed" && severity === "permanent") return "failed";
  if (event === "accepted" && current !== "failed") return "accepted";
  return current;
}
export async function validateFile(buffer: Buffer, mime: string) {
  if (!buffer.length) throw Error("Empty file");
  if (mime === "application/pdf") {
    if (
      buffer.length > 10 * 1024 * 1024 ||
      buffer.subarray(0, 5).toString() !== "%PDF-" ||
      !buffer.subarray(-1024).includes(Buffer.from("%%EOF"))
    )
      throw Error("Invalid PDF");
    return;
  }
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(mime) ||
    buffer.length > 5 * 1024 * 1024
  )
    throw Error("Invalid image");
  const { default: sharp } = await import("sharp");
  const meta = await sharp(buffer, { limitInputPixels: 40000000 }).metadata();
  if (
    !meta.format ||
    (
      {
        "image/jpeg": "jpeg",
        "image/png": "png",
        "image/webp": "webp",
      } as Record<string, string>
    )[mime] !== meta.format
  )
    throw Error("MIME mismatch");
}
