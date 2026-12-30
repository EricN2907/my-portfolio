"use client";

import { useEffect, useState } from "react";

export default function NotePlayer({ preview }: { preview: boolean }) {
  const [local, setLocal] = useState<{ url: string; name: string }>();
  const [failed, setFailed] = useState(false);
  const src = local?.url || process.env.PORTFOLIO_TRACK;
  const title = local?.name ?? "The End Of The World";

  useEffect(() => {
    if (local) return () => URL.revokeObjectURL(local.url);
  }, [local]);

  if (!src && !preview) return null;
  return (
    <div className="note-track">
      {src && (
        <>
          <div className="note-track-title">
            <i className="fa-solid fa-music" aria-hidden="true" />
            <span>
              <strong>{title}</strong>
              {!local && <small>Sienna Spiro</small>}
            </span>
          </div>
          <audio key={src} aria-label={local ? title : `${title} – Sienna Spiro`}
            controls preload="none" src={src}
            onCanPlay={() => setFailed(false)} onError={() => setFailed(true)} />
          {failed && <small role="status">Không thể phát tệp âm thanh này.</small>}
        </>
      )}
      {preview && (
        <label>
          Nghe thử trên máy này
          <input type="file" accept="audio/*" onChange={event => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            setFailed(false);
            setLocal({ url: URL.createObjectURL(file), name: file.name });
            event.currentTarget.value = "";
          }} />
          <small>Tệp chỉ phát trong tab này và không được tải lên.</small>
        </label>
      )}
    </div>
  );
}
