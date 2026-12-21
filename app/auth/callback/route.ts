import { sessionClient } from "@/lib/server/supabase";
import { siteOrigin } from "@/lib/server/env";
import { isOwner } from "@/lib/security";
export async function GET(request: Request) {
  const client = await sessionClient();
  const code = new URL(request.url).searchParams.get("code");
  if (code) {
    const { error } = await client.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user },
      } = await client.auth.getUser();
      if (isOwner(user)) return Response.redirect(siteOrigin() + "/admin", 303);
    }
  }
  await client.auth.signOut();
  return Response.redirect(siteOrigin() + "/admin?denied=1", 303);
}
