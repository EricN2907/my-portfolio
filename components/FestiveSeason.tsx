"use client";

import { useContent } from "./ContentProvider";
import { useEffect, useState, type CSSProperties } from "react";

type Season = "normal" | "christmas" | "tet";

function ChristmasTree() {
  return (
    <svg viewBox="0 0 180 260" fill="none" aria-hidden="true">
      <path d="m90 12 5 12 13 1-10 9 3 13-11-7-11 7 3-13-10-9 13-1Z" fill="#e9c77b" />
      <path d="M90 42 35 125h28l-43 62h43l-20 28h94l-20-28h43l-43-62h28Z" fill="#185b48" stroke="#77a48a" strokeWidth="1.5" />
      <path d="M90 42 72 125H35m37 0-25 62H20m52-62h45m-70 62h70" stroke="#8bb79d" opacity=".4" />
      <path d="M58 100q30 28 64 6M43 152q49 33 96 12M44 199q43 21 89 3" stroke="#e9c77b" strokeWidth="2" strokeDasharray="3 5" />
      <g fill="#e15c55"><circle cx="84" cy="88" r="6" /><circle cx="109" cy="139" r="7" /><circle cx="62" cy="174" r="7" /><circle cx="115" cy="195" r="6" /></g>
      <g fill="#f6dca0"><circle cx="98" cy="112" r="4" /><circle cx="65" cy="136" r="4" /><circle cx="91" cy="181" r="4" /></g>
      <path d="M82 216h16v22H82Z" fill="#9a7351" />
      <rect x="26" y="226" width="45" height="30" rx="3" fill="#ac3b40" /><path d="M49 226v30m-23-19h45" stroke="#f6dca0" strokeWidth="4" />
      <rect x="111" y="219" width="40" height="37" rx="3" fill="#e9c77b" /><path d="M131 219v37m-20-25h40" stroke="#a64445" strokeWidth="4" />
    </svg>
  );
}

function Lanterns() {
  return (
    <svg viewBox="0 0 180 260" fill="none" aria-hidden="true">
      <g className="lantern-swing">
        <path d="M60 0v50" stroke="#d9ac61" />
        <rect x="39" y="49" width="42" height="9" rx="3" fill="#e5bc6e" />
        <ellipse cx="60" cy="102" rx="47" ry="47" fill="#af343a" stroke="#e5bc6e" strokeWidth="2" />
        <ellipse cx="60" cy="102" rx="29" ry="47" stroke="#f6cc87" opacity=".7" />
        <ellipse cx="60" cy="102" rx="12" ry="47" stroke="#f6cc87" opacity=".7" />
        <rect x="39" y="147" width="42" height="8" rx="3" fill="#e5bc6e" />
        <path d="M60 155v19m-7 0v26m7-26v31m7-31v26" stroke="#e5bc6e" strokeWidth="3" />
      </g>
      <g className="lantern-swing lantern-swing-late">
        <path d="M137 0v108" stroke="#d9ac61" />
        <rect x="122" y="107" width="30" height="7" rx="2" fill="#e5bc6e" />
        <ellipse cx="137" cy="147" rx="34" ry="36" fill="#c34742" stroke="#e5bc6e" strokeWidth="2" />
        <ellipse cx="137" cy="147" rx="17" ry="36" stroke="#f6cc87" opacity=".7" />
        <rect x="122" y="181" width="30" height="7" rx="2" fill="#e5bc6e" />
        <path d="M137 188v18m-6 0v24m6-24v30m6-30v24" stroke="#e5bc6e" strokeWidth="3" />
      </g>
    </svg>
  );
}

function BlossomBranch() {
  return (
    <svg viewBox="0 0 220 240" fill="none" aria-hidden="true">
      <path d="M-10 230Q58 178 85 103T171 12M48 184 140 153l47-57M81 114 27 60M122 61l75 5" stroke="#916341" strokeWidth="4" strokeLinecap="round" />
      {[[86, 103], [140, 153], [187, 96], [27, 60], [171, 12], [197, 66], [57, 177]].map(([x, y], index) => (
        <g key={index} transform={`translate(${x} ${y})`}>
          {[0, 72, 144, 216, 288].map((angle) => <ellipse key={angle} cy="-9" rx="6" ry="10" transform={`rotate(${angle})`} fill={index % 2 ? "#efd17c" : "#e5ad50"} />)}
          <circle r="4" fill="#9c4b32" />
        </g>
      ))}
      <path d="M98 148q6-24 24-27-3 20-24 27M65 131q-24-5-26-24 23 3 26 24" fill="#778a50" />
    </svg>
  );
}

export default function FestiveSeason() {
  const {settings}=useContent();
  const [season, setSeason] = useState<Season>(settings.season);
  const [effects, setEffects] = useState(settings.effects);

  useEffect(() => {
    document.body.dataset.season = settings.season;
    try {
      const saved = localStorage.getItem("portfolio-season");
      if (saved === "normal" || saved === "christmas" || saved === "tet") {
        setSeason(saved);
        document.body.dataset.season = saved;
      }
      const stored=localStorage.getItem("portfolio-season-effects");
      setEffects(stored===null?settings.effects:stored!=="off");
    } catch { /* The seasonal controls also work when storage is unavailable. */ }
  }, [settings]);

  const selectSeason = (next: Season) => {
    setSeason(next);
    document.body.dataset.season = next;
    try { localStorage.setItem("portfolio-season", next); } catch { /* Keep the in-memory choice. */ }
  };

  const toggleEffects = () => {
    setEffects(!effects);
    try { localStorage.setItem("portfolio-season-effects", effects ? "off" : "on"); } catch { /* Keep the in-memory choice. */ }
  };

  return (
    <>
      <div className={`festive-atmosphere ${effects ? "" : "effects-paused"}`} aria-hidden="true">
        <div className="festive-paper" />
        <div className="festive-decoration festive-left christmas-only"><ChristmasTree /></div>
        <div className="festive-decoration festive-left tet-only"><BlossomBranch /></div>
        <div className="festive-decoration festive-right tet-only"><Lanterns /></div>
        <div className="festive-decoration festive-right christmas-only">
          <svg viewBox="0 0 180 240" fill="none">
            <path d="M48 0v70m77-70v112" stroke="#c5a96d" />
            <rect x="39" y="68" width="18" height="11" rx="2" fill="#d8b677" />
            <circle cx="48" cy="111" r="34" fill="#b74248" stroke="#eccd8c" />
            <path d="M48 89v44m-22-22h44m-38-16 32 32m0-32-32 32" stroke="#f6dfb1" strokeWidth="2" />
            <rect x="117" y="110" width="16" height="9" rx="2" fill="#d8b677" />
            <circle cx="125" cy="145" r="27" fill="#cfaa5e" stroke="#f6dfb1" />
            <path d="M101 136q24 14 48 0m-48 18q24 14 48 0" stroke="#946e34" />
          </svg>
        </div>
      </div>

      <div className={`season-particles ${effects ? "" : "effects-paused"}`} aria-hidden="true">
        {Array.from({ length: 48 }, (_, index) => (
          <span key={index} className="season-particle" style={{
            "--left": `${(index * 43 + 7) % 100}%`,
            "--duration": `${12 + index % 13}s`,
            "--delay": `${-index * 1.7}s`,
            "--size": `${4 + index % 6}px`,
            "--drift": `${index % 2 ? 45 : -45}px`,
          } as CSSProperties} />
        ))}
      </div>

      <section className="season-toolbar" aria-label="Chủ đề lễ hội" lang="vi">
        <div className="season-edition" aria-live="polite">
          <span className="season-edition-dot" />
          {season === "normal" ? "THE EVERYDAY EDITION" : season === "christmas" ? "THE CHRISTMAS EDITION" : "THE TẾT EDITION"}
        </div>
        <div className="season-options" role="group" aria-label="Chọn chủ đề">
          <button type="button" aria-pressed={season === "normal"} onClick={() => selectSeason("normal")}>Normal</button>
          <button type="button" aria-pressed={season === "christmas"} onClick={() => selectSeason("christmas")}>
            <span aria-hidden="true">✦</span> Giáng sinh
          </button>
          <button type="button" aria-pressed={season === "tet"} onClick={() => selectSeason("tet")}>
            <span aria-hidden="true">❀</span> Tết
          </button>
        </div>
        <button type="button" className="season-effects" aria-pressed={effects} onClick={toggleEffects} aria-label="Hiệu ứng tuyết và hoa rơi">
          <span aria-hidden="true">{effects ? "Ⅱ" : "▷"}</span>
          {effects ? "Dừng hiệu ứng" : "Bật hiệu ứng"}
        </button>
      </section>
    </>
  );
}
