"use client";

import { useEffect } from "react";

/**
 * Un solo audio (o video) a la vez en todo el sitio: cuando alguno empieza a
 * sonar, se pausan los demás. Así, en un chat con varias notas de voz, no
 * suenan todas encima. No dibuja nada.
 */
export function UnSoloAudio() {
  useEffect(() => {
    const alSonar = (e: Event) => {
      const actual = e.target;
      if (!(actual instanceof HTMLMediaElement)) return;
      document.querySelectorAll<HTMLMediaElement>("audio, video").forEach((m) => {
        if (m !== actual && !m.paused) m.pause();
      });
    };
    // El evento "play" no sube por la página: se escucha en la fase de captura.
    document.addEventListener("play", alSonar, true);
    return () => document.removeEventListener("play", alSonar, true);
  }, []);
  return null;
}
