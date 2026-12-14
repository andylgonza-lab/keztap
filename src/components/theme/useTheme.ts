"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  getThemeServerSnapshot,
  getThemeSnapshot,
  hasSavedMode,
  parseThemeSnapshot,
  subscribeTheme,
} from "@/lib/theme";

/**
 * Estado actual del tema (null durante el render en el servidor).
 * Todas las instancias (header, panel móvil, footer, partículas) leen lo mismo.
 */
export function useTheme() {
  const snapshot = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getThemeServerSnapshot);
  return parseThemeSnapshot(snapshot);
}

/**
 * Mientras el visitante no elija el fondo a mano, el sitio sigue el modo
 * claro/oscuro del dispositivo, también si cambia con la página abierta.
 * Se monta una sola vez (en el layout raíz).
 */
export function useFollowSystemMode() {
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => {
      if (!hasSavedMode()) document.documentElement.dataset.mode = mq.matches ? "d" : "l";
    };
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
}
