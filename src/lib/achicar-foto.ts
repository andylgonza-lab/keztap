/**
 * Achica en el navegador las fotos elegidas antes de enviarlas.
 *
 * Las fotos de celular suelen pesar 3 a 8 MB. Aquí se reducen (por defecto
 * a 1200 px por lado) y se guardan como JPG, o como WebP si se pide: quedan
 * en unos 150 a 500 KB (WebP, cerca de un 30% menos que JPG).
 * Si el navegador no sabe crear WebP (algunos iPhone antiguos), queda en JPG.
 * Si algo falla, se deja la foto original y el servidor la sigue validando
 * igual (tipo real y peso).
 */
import { AVATAR_MAX_BYTES } from "@/lib/card-schema";

const CALIDAD = 0.85;
const CALIDAD_WEBP = 0.82;

export type FormatoFoto = "jpeg" | "webp";

function aBlob(canvas: HTMLCanvasElement, tipo: string, calidad: number) {
  return new Promise<Blob | null>((ok) => canvas.toBlob(ok, tipo, calidad));
}

/** Devuelve una versión liviana de la foto (o la original si no se pudo o ya era liviana). */
export async function achicarFoto(original: File, ladoMax = 1200, formato: FormatoFoto = "jpeg"): Promise<File> {
  let final: File = original;
  try {
    const bitmap = await createImageBitmap(original, { imageOrientation: "from-image" });
    const escala = Math.min(1, ladoMax / Math.max(bitmap.width, bitmap.height));
    const yaLiviana =
      escala === 1 && original.size <= 600 * 1024 && (formato === "jpeg" || original.type === "image/webp");
    if (!yaLiviana) {
      const w = Math.round(bitmap.width * escala);
      const h = Math.round(bitmap.height * escala);
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Fondo blanco: un PNG con transparencia no queda negro al pasar a JPG.
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(bitmap, 0, 0, w, h);
        let blob = formato === "webp" ? await aBlob(canvas, "image/webp", CALIDAD_WEBP) : null;
        // Sin soporte, el navegador entrega PNG en vez de WebP: se usa JPG.
        if (!blob || blob.type !== "image/webp") blob = await aBlob(canvas, "image/jpeg", CALIDAD);
        if (blob && blob.size < original.size) {
          const nombre = original.name.replace(/\.[^.]*$/, "") || "foto";
          const ext = blob.type === "image/webp" ? "webp" : "jpg";
          final = new File([blob], `${nombre}.${ext}`, { type: blob.type });
        }
      }
    }
    bitmap.close();
  } catch {
    // Formato que el navegador no sabe leer: se queda la original.
  }
  return final;
}

/**
 * Reemplaza el archivo del input por una versión liviana.
 * Devuelve el archivo final, o `null` si no se pudo dejar bajo el límite
 * (en ese caso el input queda vacío, para no enviar algo que se rechazará).
 */
export async function achicarFotoDelInput(input: HTMLInputElement): Promise<File | null> {
  const original = input.files?.[0];
  if (!original) return null;

  const final = await achicarFoto(original);
  if (final.size > AVATAR_MAX_BYTES) {
    input.value = "";
    return null;
  }
  if (final !== original) {
    const dt = new DataTransfer();
    dt.items.add(final);
    input.files = dt.files;
  }
  return final;
}
