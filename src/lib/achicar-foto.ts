/**
 * Achica en el navegador la foto elegida antes de enviarla.
 *
 * Las fotos de celular suelen pesar 3 a 8 MB y el servidor acepta hasta 2 MB.
 * Aquí se reduce a un máximo de 1200 px por lado y se guarda como JPG, que
 * queda en unos 150 a 400 KB. Si algo falla, se deja la foto original y el
 * servidor la sigue validando igual (tipo real y peso).
 */
import { AVATAR_MAX_BYTES } from "@/lib/card-schema";

const LADO_MAX = 1200;
const CALIDAD = 0.85;

/**
 * Reemplaza el archivo del input por una versión liviana.
 * Devuelve el archivo final, o `null` si no se pudo dejar bajo el límite
 * (en ese caso el input queda vacío, para no enviar algo que se rechazará).
 */
export async function achicarFotoDelInput(input: HTMLInputElement): Promise<File | null> {
  const original = input.files?.[0];
  if (!original) return null;

  let final: File = original;
  try {
    const bitmap = await createImageBitmap(original, { imageOrientation: "from-image" });
    const escala = Math.min(1, LADO_MAX / Math.max(bitmap.width, bitmap.height));
    const yaLiviana = escala === 1 && original.size <= 600 * 1024;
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
        const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, "image/jpeg", CALIDAD));
        if (blob && blob.size < original.size) {
          const nombre = original.name.replace(/\.[^.]*$/, "") || "foto";
          final = new File([blob], `${nombre}.jpg`, { type: "image/jpeg" });
        }
      }
    }
    bitmap.close();
  } catch {
    // Formato que el navegador no sabe leer: se queda la original.
  }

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
