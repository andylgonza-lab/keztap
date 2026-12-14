/**
 * Normaliza un teléfono chileno escrito "como sea" a formato internacional.
 *   "9 1234 5678"      → "+56912345678"
 *   "+56 9 1234 5678"  → "+56912345678"
 *   "56912345678"      → "+56912345678"
 *   "22 123 4567"      → "+56221234567"  (fijo de 9 dígitos)
 * Devuelve null si no parece un número válido.
 */
export function normalizePhone(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  if (!/^[+\d\s().-]+$/.test(raw)) return null;
  const hasPlus = raw.startsWith("+");
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 9) return `+56${digits}`;
  if (digits.length === 11 && digits.startsWith("56")) return `+${digits}`;
  if (hasPlus && digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return null;
}

/** Solo dígitos, para enlaces wa.me y tel:. */
export function phoneDigits(phone: string): string {
  return phone.replace(/\D/g, "");
}

/** "+56912345678" → "+56 9 1234 5678" (solo para mostrar). */
export function formatPhone(phone: string): string {
  const d = phoneDigits(phone);
  if (d.length === 11 && d.startsWith("569")) {
    return `+56 9 ${d.slice(3, 7)} ${d.slice(7)}`;
  }
  if (d.length === 11 && d.startsWith("56")) {
    return `+56 ${d.slice(2, 4)} ${d.slice(4, 7)} ${d.slice(7)}`;
  }
  return phone.startsWith("+") ? phone : `+${d}`;
}
