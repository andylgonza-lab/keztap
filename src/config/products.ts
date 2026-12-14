import type { ProductKind } from "./design-tokens";

/**
 * Catálogo de la landing. Precios PROVISORIOS en CLP (enteros, sin decimales).
 * Más adelante este catálogo vendrá de la tabla `products` de Supabase.
 *
 * `image`: ruta en /public de la foto real. Mientras sea null se muestra
 * una ilustración marcada como "Imagen referencial".
 */
export type Product = {
  kind: ProductKind;
  slug: string;
  name: string;
  short: string;
  description: string;
  /** Precio "desde" en CLP. null = por definir. */
  priceFrom: number | null;
  formats: string[];
  features: string[];
  image: string | null;
};

export const products: Product[] = [
  {
    kind: "presentacion",
    slug: "tarjeta-presentacion",
    name: "Tarjeta de presentación digital",
    short: "Tu contacto completo con un toque.",
    description:
      "Comparte tu teléfono, WhatsApp, redes y sitio web al acercar la tarjeta a un celular. La otra persona guarda tu contacto en un clic.",
    priceFrom: 24990,
    formats: ["Tarjeta PVC", "Sticker", "Llavero"],
    features: [
      "Botón para guardar contacto",
      "WhatsApp, redes y web",
      "Cambia tus datos cuando quieras",
    ],
    image: null,
  },
  {
    kind: "sos",
    slug: "pulsera-sos",
    name: "Pulsera SOS",
    short: "Datos médicos y contactos de emergencia a mano.",
    description:
      "Quien te ayude puede ver tus datos médicos y llamar a tus contactos de emergencia escaneando la pulsera. Tú decides qué se muestra.",
    priceFrom: 18990,
    formats: ["Pulsera de silicona", "Llavero", "Sticker"],
    features: [
      "Contactos de emergencia con un toque",
      "Tú eliges qué datos se ven",
      "Ideal para niños y adultos mayores",
    ],
    image: null,
  },
  {
    kind: "conductor",
    slug: "pack-driver",
    name: "Tarjeta de conductor",
    short: "Los documentos de tu vehículo, ordenados y con PIN.",
    description:
      "Guarda una copia digital del padrón, permiso de circulación, revisión técnica, seguro y licencia. Solo se abren con tu PIN.",
    priceFrom: 20990,
    formats: ["Tarjeta PVC", "Sticker para parabrisas"],
    features: [
      "Protegida con PIN",
      "Aviso de vencimientos",
      "Todo en un solo lugar",
    ],
    image: null,
  },
  {
    kind: "recuerdo",
    slug: "recuerdos",
    name: "Recuerdos",
    short: "Audios, fotos y mensajes que quieres conservar.",
    description:
      "Reúne audios, imágenes y chats importantes en un solo lugar. Elige si son privados, con PIN o públicos.",
    priceFrom: null,
    formats: ["Llavero", "Tarjeta", "Sticker"],
    features: [
      "Privado, con PIN o público",
      "Audios, fotos y chats",
      "Un regalo con significado",
    ],
    image: null,
  },
];

export function getProduct(kind: ProductKind): Product {
  const product = products.find((p) => p.kind === kind);
  if (!product) throw new Error(`Producto desconocido: ${kind}`);
  return product;
}
