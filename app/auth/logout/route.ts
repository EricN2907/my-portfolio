import { endpoint, sameOrigin } from "@/lib/server/http";
import { sessionClient } from "@/lib/server/supabase";
import { siteOrigin } from "@/lib/server/env";
export async function POST(request: Request) {
  return endpoint(async () => {
    sameOrigin(request);
    await (await sessionClient()).auth.signOut();
    return Response.redirect(siteOrigin() + "/admin", 303);
  });
}
