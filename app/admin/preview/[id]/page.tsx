import { notFound } from "next/navigation";
import { z } from "zod";
import { requireOwner } from "@/lib/server/http";
import { db } from "@/lib/server/supabase";
import { contentSchema } from "@/lib/models";
import Portfolio from "@/components/Portfolio";
export default async function Preview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  try {
    await requireOwner();
  } catch {
    notFound();
  }
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data, error } = await db()
    .from("content_versions")
    .select("content")
    .eq("id", id)
    .single();
  if (error || !data) notFound();
  return (
    <>
      <div className="preview-banner">
        Bản xem trước riêng tư — chưa xuất bản <a href="/admin">Về quản trị</a>
      </div>
      <Portfolio content={contentSchema.parse(data.content)} preview />
    </>
  );
}
