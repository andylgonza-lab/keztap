/**
 * Configuración de marca.
 *
 * El nombre "Keztap" es PROVISORIO. Todo el sitio lee estos valores:
 * si la marca final cambia, se edita solo este archivo.
 *
 * Los datos de contacto marcados con TODO son placeholders y deben
 * reemplazarse por los reales antes de publicar.
 */
export const brand = {
  /** Nombre comercial (se pronuncia "kes-tap"). */
  name: "Keztap",
  /** Dominio sin protocolo. */
  domain: "keztap.cl",
  /** Frase corta de marca. */
  tagline: "Tu información, a un toque.",
  /** Descripción para buscadores y redes sociales. */
  description:
    "Tarjetas de presentación digitales, pulseras SOS, tarjetas para conductores y recuerdos con chip NFC y código QR. Sin apps, sin batería. Envío a todo Chile.",
  /** Número de WhatsApp en formato internacional, solo dígitos. TODO: reemplazar por el real. */
  whatsapp: "56900000000",
  /** Correo de contacto. */
  email: "contacto@keztap.cl",
  /** Usuario de Instagram sin @. TODO: confirmar. */
  instagram: "keztap.cl",
  /** País y moneda del negocio. */
  locale: "es-CL",
  currency: "CLP",
} as const;

/** URL base del sitio. En local se puede sobrescribir con NEXT_PUBLIC_SITE_URL. */
export const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || `https://${brand.domain}`
).replace(/\/$/, "");

/** Enlace a WhatsApp con un mensaje opcional prellenado. */
export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${brand.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const instagramUrl = `https://instagram.com/${brand.instagram}`;
