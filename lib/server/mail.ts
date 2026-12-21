import "server-only";
import { z } from "zod";
import { db, rpc } from "./supabase";
import { env, inbox } from "./env";
export type MailRow = {
  id: string;
  contact_id: string;
  kind: "notification" | "reply";
  recipient: string;
  reply_to: string;
  subject: string;
  body: string;
  state: string;
};
export async function sendMail(id: string) {
  const rows = await rpc<MailRow[]>("claim_mail", { p_id: id });
  const row = rows[0];
  if (!row) return;
  let state = "unknown",
    provider: string | null = null,
    errorCode: string | null = null;
  try {
    const sender =
      process.env.RESEND_FROM_EMAIL?.trim() || "portfolio@ericn2907.id.vn";
    if (!z.email().safeParse(sender).success)
      throw new Error("configuration_missing");
    if (
      row.kind === "reply" &&
      (process.env.RESEND_ALLOW_REPLIES !== "true" ||
        sender.split("@")[1].toLowerCase() === "resend.dev")
    ) {
      state = "failed";
      errorCode = "replies_not_enabled";
    } else {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${env("RESEND_API_KEY")}`,
          "Content-Type": "application/json",
          "Idempotency-Key": `portfolio/${row.id}`,
        },
        body: JSON.stringify({
          from: `EricNem Portfolio <${sender}>`,
          to: [row.recipient],
          reply_to: row.reply_to,
          subject: row.subject,
          text: row.body,
          tags: [{ name: "portfolio_mail_id", value: row.id }],
        }),
        signal: AbortSignal.timeout(12000),
        redirect: "error",
      });
      if (response.ok) {
        const payload = await response.json().catch(() => null);
        if (typeof payload?.id === "string" && payload.id.length > 0) {
          state = "accepted";
          provider = payload.id;
        } else {
          errorCode = "unconfirmed_response";
        }
      } else {
        state =
          response.status >= 500 ||
          response.status === 408 ||
          response.status === 409
            ? "unknown"
            : "failed";
        errorCode = `resend_http_${response.status}`;
      }
    }
  } catch (e) {
    if (e instanceof Error && e.message === "configuration_missing") {
      state = "failed";
      errorCode = "mail_not_configured";
    } else {
      errorCode = "unconfirmed_transport";
    }
  }
  await rpc("finish_mail", {
    p_id: id,
    p_state: state,
    p_provider: provider,
    p_error: errorCode,
  });
}
export async function notificationFor(contactId: string) {
  const { data, error } = await db()
    .from("outbox")
    .select("id")
    .eq("contact_id", contactId)
    .eq("kind", "notification")
    .is("retry_of", null)
    .single();
  if (error) throw Error("notification_not_found");
  return data.id as string;
}
export { inbox };
