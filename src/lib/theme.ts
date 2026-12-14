/**
 * Tema visual elegido por el visitante: paleta (a|b), fondo (l|d) y partículas.
 *
 * El estado vive en atributos de <html> (data-pal, data-mode, data-fx), que el
 * CSS y el canvas de partículas leen directamente. Así no hace falta un
 * contexto de React y el header y el footer quedan siempre sincronizados.
 */

export type Palette = "a" | "b";
export type Mode = "l" | "d";
export type ThemeState = { pal: Palette; mode: Mode; fx: boolean };

export const THEME_STORAGE_KEY = "tema";
export const DEFAULT_PALETTE: Palette = "b";

/**
 * Script inline para el <head>: aplica la elección guardada ANTES del primer
 * pintado (sin parpadeo). Debe ser mínimo y no depender de nada.
 * Si localStorage falla (modo privado, bloqueado), usa los valores por defecto.
 */
export const themeInitScript = `(function(){var d=document.documentElement,s={};try{s=JSON.parse(localStorage.getItem("${THEME_STORAGE_KEY}"))||{}}catch(e){}var p=s.pal==="a"||s.pal==="b"?s.pal:"${DEFAULT_PALETTE}",m=s.mode==="l"||s.mode==="d"?s.mode:(matchMedia("(prefers-color-scheme: dark)").matches?"d":"l");d.setAttribute("data-pal",p);d.setAttribute("data-mode",m);d.setAttribute("data-fx",s.fx===false?"off":"on")})()`;

type Saved = Partial<ThemeState>;

function readSaved(): Saved {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? (parsed as Saved) : {};
  } catch {
    return {};
  }
}

function save(patch: Saved) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify({ ...readSaved(), ...patch }));
  } catch {
    // Sin almacenamiento disponible: la elección dura solo esta visita.
  }
}

/** ¿El visitante eligió el fondo a mano? Si no, seguimos al dispositivo. */
export function hasSavedMode(): boolean {
  const m = readSaved().mode;
  return m === "l" || m === "d";
}

/* ---------- Lectura y suscripción (para useSyncExternalStore) ---------- */

/** Instantánea como texto estable "pal|mode|fx" ("" en el servidor). */
export function getThemeSnapshot(): string {
  const d = document.documentElement;
  return `${d.dataset.pal ?? DEFAULT_PALETTE}|${d.dataset.mode ?? "l"}|${d.dataset.fx ?? "on"}`;
}

export function getThemeServerSnapshot(): string {
  return "";
}

export function parseThemeSnapshot(snapshot: string): ThemeState | null {
  if (!snapshot) return null;
  const [pal, mode, fx] = snapshot.split("|");
  return { pal: pal as Palette, mode: mode as Mode, fx: fx !== "off" };
}

export function subscribeTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-pal", "data-mode", "data-fx"],
  });
  return () => observer.disconnect();
}

/* ---------- Escritura ---------- */

export function setPalette(pal: Palette) {
  document.documentElement.dataset.pal = pal;
  save({ pal });
}

export function setMode(mode: Mode) {
  document.documentElement.dataset.mode = mode;
  save({ mode });
}

export function setParticles(on: boolean) {
  document.documentElement.dataset.fx = on ? "on" : "off";
  save({ fx: on });
}

/* ---------- Textos y muestras de color de los controles ---------- */

export const paletteOptions: { value: Palette; label: string; short: string; swatch: string }[] = [
  {
    value: "a",
    label: "Menta, negro y blanco",
    short: "Menta",
    swatch: "linear-gradient(135deg, #2FE0A8 50%, #0A0A0A 50%)",
  },
  {
    value: "b",
    label: "Azul, negro y menta",
    short: "Azul",
    swatch: "linear-gradient(135deg, #2563EB 50%, #2FE0A8 50%)",
  },
];

export const modeOptions: { value: Mode; label: string }[] = [
  { value: "l", label: "Claro" },
  { value: "d", label: "Oscuro" },
];
