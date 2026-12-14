/**
 * Generación de slugs para los chips: https://keztap.cl/c/[slug]
 *
 * - Usa el generador criptográfico del sistema (crypto.getRandomValues),
 *   nunca Math.random.
 * - Alfabeto sin caracteres confundibles (0/O, 1/l/I) para que se pueda
 *   leer o dictar si hace falta.
 * - 14 caracteres de un alfabeto de 56 símbolos ≈ 81 bits de azar:
 *   imposible de adivinar o recorrer en orden.
 * - Muestreo por rechazo para que cada carácter tenga la misma probabilidad.
 */
export const SLUG_ALPHABET =
  "23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
export const SLUG_MIN_LENGTH = 12;
export const SLUG_DEFAULT_LENGTH = 14;

/** Mismo patrón que valida la base de datos (tabla `tags`). */
export const SLUG_PATTERN = /^[A-Za-z0-9]{12,32}$/;

export function generateSlug(length: number = SLUG_DEFAULT_LENGTH): string {
  if (!Number.isInteger(length) || length < SLUG_MIN_LENGTH || length > 32) {
    throw new Error(`El largo del slug debe estar entre ${SLUG_MIN_LENGTH} y 32`);
  }
  const n = SLUG_ALPHABET.length;
  // Mayor múltiplo de n que cabe en un byte: descartamos valores por encima
  // para evitar sesgo.
  const limit = 256 - (256 % n);
  let out = "";
  while (out.length < length) {
    const bytes = new Uint8Array(length * 2);
    crypto.getRandomValues(bytes);
    for (const b of bytes) {
      if (b < limit) out += SLUG_ALPHABET[b % n];
      if (out.length === length) break;
    }
  }
  return out;
}
