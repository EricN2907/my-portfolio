import { z } from "zod";
import { verifyWebhook } from "@/lib/security";
import { env } from "@/lib/server/env";
import { endpoint, readJson, json } from "@/lib/server/http";
import { rpc } from "@/lib/server/supabase";
export const runtime = "nodejs";
export async function POST(request: Request) {
  return endpoint(async () => {
    const body = z.record(z.string(),z.unknown()).parse(await readJson(request, 65536));
    if (!verifyWebhook(body.signature, env("MAILGUN_WEBHOOK_SIGNING_KEY")))
      return json({ error: "invalid_signature" }, 406);
    const signature = body.signature as { token: string };
    const event = z
      .object({
        id: z.string().min(1).max(200),
        event: z.enum(["accepted", "delivered", "failed"]),
        severity: z.string().optional(),
        recipient: z.email(),
        "user-variables": z.object({ portfolio_mail_id: z.uuid() }),
      })
      .safeParse(body["event-data"]);
    if (!event.success) return json({ received: true });
    const e = event.data;
    await rpc("apply_mail_event", {
      p_event: e.id,
      p_token: signature.token,
      p_mail: e["user-variables"].portfolio_mail_id,
      p_recipient: e.recipient,
      p_kind: e.event,
      p_severity: e.severity ?? null,
    });
    return json({ received: true });
  });
}
