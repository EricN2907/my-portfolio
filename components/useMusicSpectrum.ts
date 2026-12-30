import { useEffect, useRef, type RefObject } from "react";

// Each vertical stroke is centred on the baseline of a 32-unit viewBox.
function bars(count: number, bins?: Uint8Array) {
  let path = "";
  let start = 1;
  for (let i = 0; i < count; i++) {
    let height = 3 + Math.round(7 * Math.abs(Math.sin(i * 1.8) * Math.cos(i * .45)));
    if (bins) {
      // Give each bar its own bins, with finer resolution in the bass.
      const end = 1 + i + 1 + Math.round((192 - count) * ((i + 1) / count) ** 2);
      let peak = 0;
      for (let j = start; j < end; j++) peak = Math.max(peak, bins[j]);
      height = 1 + Math.round(13 * (peak / 255) ** 2);
      start = end;
    }
    path += `M${i * 6 + 3} ${16 - height}v${height * 2}`;
  }
  return path;
}

export const miniWave = bars(7);
export const fullWave = bars(52);

export function useMusicSpectrum(audio: RefObject<HTMLAudioElement | null>, src?: string) {
  const mini = useRef<SVGPathElement>(null);
  const full = useRef<SVGPathElement>(null);

  useEffect(() => {
    const player = audio.current;
    if (!player || !window.AudioContext) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let context: AudioContext | undefined;
    let analyser: AnalyserNode | undefined;
    const bins = new Uint8Array(512);
    let frame = 0;
    let last = 0;
    let active = false;

    function draw(now: number) {
      if (!analyser) return;
      if (now - last >= 1000 / 24) {
        last = now;
        analyser.getByteFrequencyData(bins);
        mini.current?.setAttribute("d", bars(7, bins));
        if (full.current?.closest(":popover-open")) full.current.setAttribute("d", bars(52, bins));
      }
      frame = requestAnimationFrame(draw);
    }

    function stop() {
      active = false;
      cancelAnimationFrame(frame);
      frame = 0;
      mini.current?.setAttribute("d", miniWave);
      full.current?.setAttribute("d", fullWave);
    }

    async function sync() {
      if (!player || player.paused || player.ended || document.hidden || reduced.matches) return stop();
      if (active) return;
      active = true;
      try {
        context ??= new AudioContext();
        if (context.state !== "running") await context.resume();
        // Keep native playback intact until the audio context is ready.
        if (!active || context.state !== "running" || frame) return;
        if (!analyser) {
          analyser = context.createAnalyser();
          analyser.fftSize = 1024;
          analyser.smoothingTimeConstant = .7;
          analyser.maxDecibels = -14;
          const source = context.createMediaElementSource(player);
          source.connect(context.destination);
          source.connect(analyser);
        }
        frame = requestAnimationFrame(draw);
      } catch {
        // Playback can continue without Web Audio on restricted browsers.
        stop();
      }
    }

    const stops = ["pause", "waiting", "ended", "emptied", "error"];
    player.addEventListener("playing", sync);
    stops.forEach(event => player.addEventListener(event, stop));
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      player.removeEventListener("playing", sync);
      stops.forEach(event => player.removeEventListener(event, stop));
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      void context?.close();
    };
  }, [audio, src]);

  return { mini, full };
}
