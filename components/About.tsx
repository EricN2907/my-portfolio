"use client";
import { useContent } from "./ContentProvider";
import Signature from "./Signature";

export default function About() {
  const { profile } = useContent();
  return (
    <section id="about" className="quotes-section about-note" lang="vi">
      <div className="philosophy-panel">
        <div className="philosophy-manifesto">
          <h2 className="philosophy-eyebrow">Ghi chú cho mình</h2>
          <blockquote className="philosophy-quote">{profile.philosophy}</blockquote>
          <div className="philosophy-signoff">
            <Signature name="Eric Nem" allowCustomDraw={false} defaultMode="font" className="philosophy-signature" />
          </div>
        </div>
      </div>
    </section>
  );
}
