import { z } from "zod";
import { db } from "@/lib/server/supabase";
import { requireOwner, endpoint, HttpError } from "@/lib/server/http";
export const runtime = "nodejs";
export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  return endpoint(async () => {
    const { id } = await context.params;
    if (!z.uuid().safeParse(id).success) throw new HttpError(404, "not_found");
    const client = db();
    const { data: state, error: stateError } = await client
      .from("site_state")
      .select("published_version")
      .single();
    if (stateError) throw Error("media_unavailable");
    const { data: reference, error: refError } = await client
      .from("version_assets")
      .select("asset_id")
      .eq(
        "version_id",
        state.published_version ?? "00000000-0000-0000-0000-000000000000",
      )
      .eq("asset_id", id)
      .maybeSingle();
    if (refError) throw Error("media_unavailable");
    if (!reference) {
      try {
        await requireOwner();
      } catch {
        throw new HttpError(404, "not_found");
      }
    }
    const { data: asset, error } = await client
      .from("assets")
      .select("path,mime,ready")
      .eq("id", id)
      .single();
    if (error || !asset?.ready) throw new HttpError(404, "not_found");
    const { data: blob, error: downloadError } = await client.storage
      .from("portfolio-private")
      .download(asset.path);
    if (downloadError || !blob) throw new HttpError(404, "not_found");
    return new Response(blob.stream(), {
      headers: {
        "Content-Type": asset.mime,
        "Content-Disposition":
          asset.mime === "application/pdf"
            ? 'attachment; filename="Nguyen-Hoang-Nam-CV.pdf"'
            : "inline",
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
      },
    });
  });
}
