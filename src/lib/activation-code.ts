/**
 * Código del empaque: lo escribe el cliente para dejar lista su tarjeta.
 *
 * - 8 caracteres de un alfabeto de 31 símbolos sin confundibles
 *   (sin 0/O, 1/I/L): ≈ 39 bits de azar. Con el bloqueo de 5 intentos
 *   cada 30 minutos, adivinarlo no es posible en la práctica.
 * - Generador criptográfico y muestreo por rechazo (sin sesgo).
 * - Se muestra como XXXX-XXXX para leerlo fácil. Al validar se quitan
 *   guiones y espacios (normalizeActivationCode en lib/tags.ts).
 */
export const CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 8;

export function generateActivationCode(): string {
  const n = CODE_ALPHABET.length;
  const limit = 256 - (256 % n);
  let out = "";
  while (out.length < CODE_LENGTH) {
    const bytes = new Uint8Array(CODE_LENGTH * 2);
    crypto.getRandomValues(bytes);
    for (const b of bytes) {
      if (b < limit) out += CODE_ALPHABET[b % n];
      if (out.length === CODE_LENGTH) break;
    }
  }
  return out;
}

/** ABCD2345 → ABCD-2345 */
export function formatActivationCode(code: string): string {
  return code.length === 8 ? `${code.slice(0, 4)}-${code.slice(4)}` : code;
}
