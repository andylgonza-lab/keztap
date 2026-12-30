import type { ProductKind } from "./design-tokens";

/**
 * Catálogo de la landing: textos, fotos y formatos. Los PRECIOS que se ven en la
 * página vienen de la tabla `products` de Supabase (ver lib/catalog.ts); los de
 * aquí son el respaldo (si la BD no responde) y los de la vitrina de GitHub Pages.
 * Mantenerlos iguales a Supabase. Precios en CLP, definidos el 2026-12-15.
 * Textos según CLAUDE.md §5.7: voz cercana, sin tecnicismos (glosario).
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
  /** Precio en CLP. null = todavía no se vende ("Próximamente"). */
  price: number | null;
  /** Solo Recuerdos: precio del plan Premium (producto "recuerdos-premium"). null = no se muestra. */
  premiumPrice?: number | null;
  formats: string[];
  features: string[];
  image: string | null;
  /** true si la foto no es del producto real (p. ej. generada con IA): muestra "Imagen referencial". */
  imageIsReference?: boolean;
  /** Qué parte de la foto mostrar al recortarla (CSS object-position, p. ej. "50% 40%"). */
  imagePosition?: string;
};

export const products: Product[] = [
  {
    kind: "presentacion",
    slug: "tarjeta-presentacion",
    name: "Tarjeta de presentación digital",
    short: "Que te encuentren y te recuerden.",
    description:
      "Que te encuentren y te recuerden. Acercan su celular a tu tarjeta y ven tu nombre, tu WhatsApp y tus redes. Si cambias de número, lo actualizas tú y tu tarjeta sigue sirviendo.",
    price: 14990,
    formats: ["Tarjeta", "Sticker", "Llavero"],
    features: [
      "Te guardan en su celular con un toque",
      "Tu WhatsApp, tus redes y tu sitio web",
      "Cambias tus datos cuando quieras",
    ],
    image: "/productos/tarjeta_presentacion.webp",
    imageIsReference: true,
  },
  {
    kind: "sos",
    slug: "pulsera-sos",
    name: "Pulsera SOS",
    short: "Habla por ti cuando tú no puedes.",
    description:
      "Si alguna vez no puedes explicar lo que te pasa, tu pulsera lo hace por ti: quién eres, qué necesitan saber y a quién llamar. Tú eliges qué información se muestra.",
    // Sin stock por ahora (dic. 2026): "Próximamente". Precio guardado: $39.990.
    price: null,
    formats: ["Pulsera de silicona", "Llavero", "Sticker"],
    features: [
      "A quién llamar, a un toque",
      "Tú eliges qué se muestra y qué no",
      "Para niños, adultos mayores y para ti",
    ],
    image: "/productos/pulsera_sos.webp",
    imageIsReference: true,
  },
  {
    kind: "mascota",
    slug: "placa-mascota",
    name: "Placa para mascotas",
    short: "Para que vuelva a casa.",
    description:
      "Si tu mascota se pierde, quien la encuentre acerca su celular a la placa y ve su nombre, su foto y a quién llamar. Puede escribirte por WhatsApp y contarte dónde está. La placa no tiene GPS.",
    // Sin stock por ahora (dic. 2026): "Próximamente". Precio guardado: $19.990.
    price: null,
    formats: ["Placa para el collar", "Llavero"],
    features: [
      "Su foto, su nombre y cómo cuidarla",
      "Te llaman o te escriben con un toque",
      "Modo búsqueda si se pierde",
    ],
    image: "/productos/placa_mascota.webp",
    imageIsReference: true,
  },
  {
    kind: "conductor",
    slug: "pack-driver",
    name: "Tarjeta de conductor",
    short: "Los papeles del auto, siempre a mano.",
    description:
      "Ten a mano los datos y documentos de tu vehículo, sin revolver la guantera. Se abren con tu clave. Recuerda que los documentos oficiales siguen siendo los que exige la ley.",
    price: 25990,
    formats: ["Tarjeta PVC", "Sticker para parabrisas"],
    features: [
      "Se abre solo con tu clave",
      "Fechas de vencimiento a la vista",
      "Permiso de circulación, SOAP, revisión técnica y padrón",
    ],
    image: "/productos/tarjeta_conductor.webp",
    imageIsReference: true,
  },
  {
    kind: "recuerdo",
    slug: "recuerdos",
    name: "Recuerdos",
    short: "Lo que no quieres olvidar, cerca de los tuyos.",
    description:
      "Una voz que no quieres olvidar, una foto, una conversación. Guárdalas en un lugar cuidado y compártelas con quienes tú quieras, con solo acercar el celular.",
    price: 29990,
    premiumPrice: 39990,
    formats: ["Llavero", "Tarjeta", "Sticker"],
    features: [
      "Fotos, audios, textos y chats de WhatsApp (sin videos)",
      "Básico: 100 MB y chats solo con su texto",
      "Premium: 250 MB y el chat completo, con fotos, stickers y notas de voz",
      "Solo para ti, con clave o para todos",
      "2 años incluidos; después, renovación anual de $9.990",
    ],
    image: "/productos/recuerdo.webp",
    imageIsReference: true,
  },
];

export function getProduct(kind: ProductKind): Product {
  const product = products.find((p) => p.kind === kind);
  if (!product) throw new Error(`Producto desconocido: ${kind}`);
  return product;
}
