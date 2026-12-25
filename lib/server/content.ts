import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "./supabase";
import { configured, env } from "./env";
import { contentSchema } from "../models";
import { defaultContent } from "../default-content";
const loadPublished = unstable_cache(
  async (project: string) => {
    if (!project) return null;
    const client = db();
    const { data: state, error } = await client
      .from("site_state")
      .select("published_version")
      .single();
    if (error) throw new Error("content_unavailable");
    if (!state.published_version) return null;
    const { data, error: readError } = await client
      .from("content_versions")
      .select("content")
      .eq("id", state.published_version)
      .single();
    if (readError) throw new Error("content_unavailable");
    return contentSchema.parse(data.content);
  },
  ["portfolio-content-runtime-v2"],
  { tags: ["portfolio-content"], revalidate: 300 },
);

export async function publishedContent() {
  // Use the same runtime lookup as db(). Next inlines direct NEXT_PUBLIC_* reads at build time.
  const project = configured() ? env("NEXT_PUBLIC_SUPABASE_URL") : "";
  // Never persist bundled copy across deployments in the shared data cache.
  return (await loadPublished(project)) ?? defaultContent;
}
