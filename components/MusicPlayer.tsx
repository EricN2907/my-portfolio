"use client";

import { useEffect, useId, useRef, useState } from "react";
import styles from "./MusicPlayer.module.css";
import { fullWave, miniWave, useMusicSpectrum } from "./useMusicSpectrum";

function SpectrumGradient({ id }: { id: string }) {
  return (
    <defs>
      <linearGradient id={id}>
        <stop stopColor="#57f5e5" />
        <stop offset=".24" stopColor="#7ec6ff" />
        <stop offset=".47" stopColor="#c69aff" />
        <stop offset=".7" stopColor="#ff79bc" />
        <stop offset="1" stopColor="#ffdb83" />
      </linearGradient>
    </defs>
  );
}

export default function MusicPlayer({ preview }: { preview: boolean }) {
  const audio = useRef<HTMLAudioElement>(null);
  const panelId = useId();
  const [local, setLocal] = useState<{ url: string; name: string }>();
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const src = local?.url || process.env.PORTFOLIO_TRACK;
  const canPickFile = preview || process.env.NODE_ENV === "development";
  const { mini, full } = useMusicSpectrum(audio, src);
  const title = local?.name ?? "The End Of The World";
  const label = local ? title : `${title} – Sienna Spiro`;

  useEffect(() => {
    if (local) return () => URL.revokeObjectURL(local.url);
  }, [local]);

  useEffect(() => {
    const player = audio.current;
    if (!player || !src || preview || local) return;

    const controller = new AbortController();
    const { signal } = controller;
    // A manual Play or Pause always takes priority over the pending retry.
    const cancel = () => controller.abort();
    player.addEventListener("play", cancel, { signal });
    player.addEventListener("pause", cancel, { signal });

    function retry(event: MouseEvent | KeyboardEvent) {
      if (!event.isTrusted || event.defaultPrevented) return;
      if (event.target instanceof Element && event.target.closest("aside")) return;
      if (event instanceof KeyboardEvent &&
          (event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
           ["Shift", "Escape", "Tab"].includes(event.key))) return;
      if (player?.paused) void player.play().catch(handleError);
    }

    function handleError(error: unknown) {
      if (signal.aborted || player !== audio.current) return;
      if (error instanceof DOMException && error.name === "NotAllowedError") {
        document.addEventListener("click", retry, { signal });
        document.addEventListener("keydown", retry, { signal });
      } else if (!(error instanceof DOMException && error.name === "AbortError")) {
        cancel();
        setFailed(true);
      }
    }

    void player.play().catch(handleError);
    return () => {
      cancel();
      player.pause();
    };
  }, [local, preview, src]);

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

  if (!src && !canPickFile) return null;
  const track = src && (
    <span className={styles.track}>
      <strong>{title}</strong>
      {!local && <small>Sienna Spiro</small>}
    </span>
  );

  return (
    <aside className={styles.dock} data-playing={playing} aria-label="Trình phát nhạc" lang="vi">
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
          <SpectrumGradient id={`${panelId}-mini`} />
          <path ref={mini} d={miniWave} stroke={`url(#${panelId}-mini)`} />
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
            <SpectrumGradient id={`${panelId}-full`} />
            <path ref={full} d={fullWave} stroke={`url(#${panelId}-full)`} />
          </svg>
        </div>
        {src && (
          <audio ref={audio} key={src} aria-label={label} controls preload="none" src={src}
            onPlay={() => { setPlaying(true); setFailed(false); }}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onError={() => { setPlaying(false); setFailed(true); }} />
        )}
        {canPickFile && (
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
