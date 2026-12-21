import { endpoint, sameOrigin, json } from "@/lib/server/http";
import { sessionClient } from "@/lib/server/supabase";
import { siteOrigin, configured } from "@/lib/server/env";
export async function POST(request: Request) {
  return endpoint(async () => {
    sameOrigin(request);
    if (!configured()) return json({ error: "setup_required" }, 503);
    const client = await sessionClient();
    const { data, error } = await client.auth.signInWithOAuth({
      provider: "github",
      options: { redirectTo: siteOrigin() + "/auth/callback" },
    });
    if (error || !data.url) return json({ error: "login_unavailable" }, 503);
    return Response.redirect(data.url, 303);
  });
}
