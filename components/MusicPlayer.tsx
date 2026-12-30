"use client";

import { useEffect, useId, useRef, useState } from "react";
import styles from "./MusicPlayer.module.css";
import { fullWave, miniWave, useMusicSpectrum } from "./useMusicSpectrum";

export default function MusicPlayer({ preview }: { preview: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const panelId = useId();
  const [local, setLocal] = useState<{ url: string; name: string }>();
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const src = local?.url || process.env.PORTFOLIO_TRACK;
  const { mini, full } = useMusicSpectrum(audio, src);
  const title = local?.name ?? "The End Of The World";
  const label = local ? title : `${title} – Sienna Spiro`;

  useEffect(() => {
    if (local) return () => URL.revokeObjectURL(local.url);
  }, [local]);

  async function togglePlayback() {
    const player = audio.current;
    if (!player) return;
    if (!player.paused) return player.pause();
    try {
      if (player.error) player.load();
      await player.play();
    } catch (error) {
      if (player === audio.current && !(error instanceof DOMException && error.name === "AbortError")) {
        setFailed(true);
      }
    }
  }

  if (!src && !preview) return null;
  const track = src && (
    <span className={styles.track}>
      <strong>{title}</strong>
      {!local && <small>Sienna Spiro</small>}
    </span>
  );

  return (
    <aside className={styles.dock} aria-label="Trình phát nhạc" lang="vi">
      {src && (
        <button className={styles.play} type="button" onClick={togglePlayback}
          aria-label={`${playing ? "Tạm dừng" : "Phát"} ${label}`}>
          <i aria-hidden="true" className={playing ? "fa-solid fa-pause" : "fa-solid fa-play"} />
        </button>
      )}
      <button className={styles.expand} type="button" popoverTarget={panelId}
        aria-label="Điều khiển nhạc" title="Điều khiển nhạc">
        {track}
        <svg className={styles.mini} viewBox="0 0 42 32" aria-hidden="true">
          <path ref={mini} d={miniWave} />
        </svg>
      </button>
      {failed && <span className={styles.error} role="status">Không thể phát tệp âm thanh này.</span>}
      <div className={styles.panel} id={panelId} popover="auto">
        <div className={styles.scene}>
          <div className={styles.header}>
            {track || "Nghe thử"}
            <button type="button" popoverTarget={panelId} popoverTargetAction="hide" aria-label="Thu gọn">
              <i className="fa-solid fa-xmark" aria-hidden="true" />
            </button>
          </div>
          <svg className={styles.wave} viewBox="0 0 312 32" aria-hidden="true">
            <path ref={full} d={fullWave} />
          </svg>
        </div>
        {src && (
          <audio ref={audio} key={src} aria-label={label} controls preload="none" src={src}
            onPlay={() => { setPlaying(true); setFailed(false); }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => { setPlaying(false); setFailed(true); }} />
        )}
        {preview && (
          <label>
            Nghe thử trên máy này
            <input type="file" accept="audio/*" onChange={event => {
              const file = event.currentTarget.files?.[0];
              if (!file) return;
              setPlaying(false);
              setFailed(false);
              setLocal({ url: URL.createObjectURL(file), name: file.name });
              event.currentTarget.value = "";
            }} />
            <small>Tệp chỉ phát trong tab này và không được tải lên.</small>
          </label>
        )}
      </div>
    </aside>
  );
}
