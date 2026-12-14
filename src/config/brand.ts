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
    "Tarjetas y pulseras que llevan lo importante por ti: tu contacto, tus datos de emergencia, los papeles del auto o tus recuerdos. Acércalas a un celular y listo. Despachamos a todo Chile.",
  /**
   * Número de WhatsApp en formato internacional, SOLO dígitos (sin +, espacios
   * ni guiones). Ejemplo: "569XXXXXXXX". Si queda vacío, el botón flotante de
   * WhatsApp no se muestra.
   */
  // TODO: número FICTICIO mientras el repositorio sea público. Poner el real antes de vender.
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

/** ¿Hay un número de WhatsApp válido configurado? */
export const hasWhatsapp = /^\d{8,15}$/.test(brand.whatsapp);

/** Mensaje precargado del botón flotante de WhatsApp. */
export const whatsappDefaultMessage = `Hola, quiero información sobre los productos de ${brand.name}`;

/** Enlace a WhatsApp con un mensaje opcional prellenado. */
export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${brand.whatsapp.replace(/\D/g, "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const instagramUrl = `https://instagram.com/${brand.instagram}`;
