/**
 * Modo "vitrina" para GitHub Pages.
 *
 * GitHub Pages solo sirve archivos fijos: no tiene servidor. Por eso, al
 * publicar ahí se arma una versión de muestra con la página principal, los
 * ejemplos y los textos legales, SIN ingreso ni "tu espacio".
 *
 * Estas variables solo se activan en el flujo de GitHub Actions
 * (.github/workflows/pages.yml). En local y en Vercel quedan apagadas.
 */
export const isStaticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

/** Carpeta donde vive el sitio en GitHub Pages (por ejemplo "/keztap"). */
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Antepone la carpeta del sitio a un archivo de /public (imágenes, etc.). */
export function assetPath(path: string): string {
  return path.startsWith("/") ? `${basePath}${path}` : path;
}
