"use client";

import { useFollowSystemMode } from "./useTheme";

/** Sin interfaz: mantiene el fondo sincronizado con el dispositivo si el visitante no eligió uno. */
export function ThemeSync() {
  useFollowSystemMode();
  return null;
}
