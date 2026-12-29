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
            <a className="note-track" target="_blank" rel="noopener noreferrer"
              href="https://open.spotify.com/track/5TD9DWILo3k2FG7GmxyXML">
              <i className="fa-brands fa-spotify" aria-hidden="true" />
              <span><strong lang="en">The End Of The World</strong><small>Sienna Spiro · Mở trên Spotify ↗</small></span>
            </a>
            <Signature name="Eric Nem" allowCustomDraw={false} defaultMode="font" className="philosophy-signature" />
          </div>
        </div>
      </div>
    </section>
  );
}
