import { readFile } from "node:fs/promises";
import path from "node:path";
import { publishedContent } from "@/lib/server/content";
import { endpoint, HttpError } from "@/lib/server/http";
import { mediaResponse, serveMedia } from "@/lib/server/media";

export const runtime = "nodejs";

export async function GET() {
  return endpoint(async () => {
    const { profile } = await publishedContent();
    if (profile.cv === "/Nguyen-Hoang-Nam-CV.pdf") {
      const file = await readFile(path.join(process.cwd(), "public", "Nguyen-Hoang-Nam-CV.pdf"));
      return mediaResponse(new Uint8Array(file), "application/pdf");
    }
    const asset = /^\/api\/media\/([a-f0-9-]{36})$/i.exec(profile.cv);
    if (!asset) throw new HttpError(404, "not_found");
    return serveMedia(asset[1], "cv");
  });
}
