"use client";
import { useContent } from "./ContentProvider";
import Signature from "./Signature";
import NotePlayer from "./NotePlayer";

export default function About({ preview }: { preview: boolean }) {
  const { profile } = useContent();
  return (
    <section id="about" className="quotes-section about-note" lang="vi">
      <div className="philosophy-panel">
        <div className="philosophy-manifesto">
          <h2 className="philosophy-eyebrow">Ghi chú cho mình</h2>
          <blockquote className="philosophy-quote">{profile.philosophy}</blockquote>
          <div className="philosophy-signoff">
            <NotePlayer preview={preview || process.env.NODE_ENV === "development"} />
            <Signature name="Eric Nem" allowCustomDraw={false} defaultMode="font" className="philosophy-signature" />
          </div>
        </div>
      </div>
    </section>
  );
}
