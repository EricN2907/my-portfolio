import { createHmac } from "node:crypto";
import { contactSchema } from "@/lib/models";
import { env, configured, inbox } from "@/lib/server/env";
import { endpoint, readJson, sameOrigin, json } from "@/lib/server/http";
import { rpc } from "@/lib/server/supabase";
import { sendMail, notificationFor } from "@/lib/server/mail";
export const runtime = "nodejs";
export async function POST(request: Request) {
  return endpoint(async () => {
    sameOrigin(request);
    const input = contactSchema.parse(await readJson(request, 16384));
    if (input.website) return json({ accepted: true }, 202);
    if (!configured()) return json({ error: "contact_unavailable" }, 503);
    // Vercel overwrites x-vercel-forwarded-for; other hosts must provide TRUSTED_PROXY_IP_HEADER.
    const header = process.env.VERCEL
      ? "x-vercel-forwarded-for"
      : process.env.TRUSTED_PROXY_IP_HEADER;
    const ip = header
      ? request.headers.get(header)?.split(",")[0].trim()
      : process.env.NODE_ENV === "development"
        ? "local"
        : null;
    if (!ip) return json({ error: "contact_unavailable" }, 503);
    const bucket = createHmac("sha256", env("CONTACT_RATE_SECRET"))
      .update(ip)
      .digest("hex");
    const id = await rpc<string>("accept_contact", {
      p_request: input.requestId,
      p_name: input.name,
      p_email: input.email,
      p_message: input.message,
      p_limit: bucket,
      p_recipient: inbox(),
    });
    try {
      await sendMail(await notificationFor(id));
    } catch {
      console.error("portfolio.notification_pending");
    }
    return json({ accepted: true }, 202);
  });
}
