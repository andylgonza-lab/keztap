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
    "Tarjetas, pulseras y placas que llevan lo importante por ti: tu contacto, tus datos de emergencia, los de tu mascota, los papeles del auto o tus recuerdos. Acércalas a un celular y listo. No hay que instalar nada.",
  /**
   * Número de WhatsApp en formato internacional, SOLO dígitos (sin +, espacios
   * ni guiones). Ejemplo: "569XXXXXXXX". El real se lee de la variable de
   * entorno NEXT_PUBLIC_WHATSAPP (en Vercel), para que no quede en el
   * repositorio público. Sin ella se usa un número FICTICIO de ejemplo.
   */
  whatsapp: (process.env.NEXT_PUBLIC_WHATSAPP ?? "").replace(/\D/g, "") || "56900000000",
  /** Correo de contacto. */
  email: "contacto@keztap.cl",
  /** Usuario de Instagram sin @. TODO: confirmar. */
  instagram: "keztap.cl",
  /** Quién hizo el sitio (pie de página). */
  creador: "Andy Gonzalez",
  /** Desde dónde se vende (pie de página y datos para buscadores). */
  ciudad: "Los Álamos",
  region: "Región del Biobío",
  // Zona donde se entrega en mano (franja sobre la cabecera).
  zonaEntrega: "la provincia de Arauco",
  /** Fecha en que se creó el sitio (AAAA-MM-DD). Solo se usa el año, para el ©. */
  creadoEl: "2026-12-14",
  /**
   * Identificación del vendedor que pide la ley del consumidor al vender en
   * línea. Se leen de variables de entorno (ver .env.example) para que no
   * queden en el repositorio público. Vacíos = no se muestran (y las páginas
   * legales indican que están por completar).
   */
  titular: process.env.NEXT_PUBLIC_LEGAL_TITULAR ?? "",
  rut: process.env.NEXT_PUBLIC_LEGAL_RUT ?? "",
  domicilio: process.env.NEXT_PUBLIC_LEGAL_DOMICILIO ?? "",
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
