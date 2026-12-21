import "server-only";
import { unstable_cache } from "next/cache";
import { db } from "./supabase";
import { configured } from "./env";
import { contentSchema } from "../models";
import { defaultContent } from "../default-content";
const loadPublished = unstable_cache(
  async (project: string) => {
    if (project === "unconfigured") return defaultContent;
    const client = db();
    const { data: state, error } = await client
      .from("site_state")
      .select("published_version")
      .single();
    if (error) throw new Error("content_unavailable");
    if (!state.published_version) return defaultContent;
    const { data, error: readError } = await client
      .from("content_versions")
      .select("content")
      .eq("id", state.published_version)
      .single();
    if (readError) throw new Error("content_unavailable");
    return contentSchema.parse(data.content);
  },
  ["portfolio-content-v1"],
  { tags: ["portfolio-content"], revalidate: 300 },
);

export async function publishedContent(){
  return loadPublished(configured()?process.env.NEXT_PUBLIC_SUPABASE_URL!:"unconfigured");
}
