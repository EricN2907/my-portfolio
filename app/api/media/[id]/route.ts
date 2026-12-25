import { endpoint } from "@/lib/server/http";
import { serveMedia } from "@/lib/server/media";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return endpoint(async () => {
    const { id } = await context.params;
    return serveMedia(id, "media");
  });
}
