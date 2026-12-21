import { z } from "zod";
import { Webhook } from "svix";
import { env } from "@/lib/server/env";
import { endpoint, readText, json } from "@/lib/server/http";
import { rpc } from "@/lib/server/supabase";

export const runtime = "nodejs";

const eventSchema = z.object({
  type: z.enum([
    "email.sent",
    "email.delivered",
    "email.delivery_delayed",
    "email.bounced",
    "email.failed",
    "email.suppressed",
  ]),
  data: z.object({
    email_id: z.uuid(),
    to: z.array(z.email()).length(1),
    tags: z.object({ portfolio_mail_id: z.uuid() }),
  }),
});

export async function POST(request: Request) {
  return endpoint(async () => {
    const raw = await readText(request, 65536);
    const verifier = new Webhook(env("RESEND_WEBHOOK_SECRET"));
    const id = request.headers.get("svix-id") ?? "";
    if (!id || id.length > 200)
      return json({ error: "invalid_signature" }, 400);
    let verified: unknown;
    try {
      verifier.verify(raw, {
        "svix-id": id,
        "svix-timestamp": request.headers.get("svix-timestamp") ?? "",
        "svix-signature": request.headers.get("svix-signature") ?? "",
      });
      // Svix 2 verifies without returning parsed JSON. Parse only after verification.
      verified = JSON.parse(raw);
    } catch {
      return json({ error: "invalid_signature" }, 400);
    }
    // Other applications can share a Resend account. Only our tagged messages apply.
    const body = z.record(z.string(), z.unknown()).parse(verified);
    const parsed = eventSchema.safeParse(body);
    if (!parsed.success) return json({ received: true });
    const event = parsed.data;
    const kind =
      event.type === "email.delivered"
        ? "delivered"
        : ["email.bounced", "email.failed", "email.suppressed"].includes(
              event.type,
            )
          ? "failed"
          : "accepted";
    await rpc("apply_mail_event", {
      p_event: `resend:${id}`,
      p_token: `resend:${id}`,
      p_mail: event.data.tags.portfolio_mail_id,
      p_recipient: event.data.to[0],
      p_kind: kind,
      p_severity: kind === "failed" ? "permanent" : null,
    });
    return json({ received: true });
  });
}
