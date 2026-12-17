/**
 * Instructivo para el cliente: los pasos para dejar lista su tarjeta.
 * Un solo lugar para los textos, que usan la hoja para imprimir (PDF) y el
 * mensaje de WhatsApp. Lenguaje simple (CLAUDE.md §5.7).
 */
import type { ProductKind } from "@/config/design-tokens";

export type InstructivoTarjeta = {
  tipo: ProductKind;
  producto: string;
  slug: string;
  /** Dirección de la tarjeta, sin "https://" (para mostrar). */
  direccion: string;
  /** Enlace directo para dejarla lista (lleva la tarjeta ya puesta). */
  activarUrl: string;
  /** Código recién creado. null = la tarjeta ya está lista (tiene dueño). */
  codigo: string | null;
  plan: "basico" | "premium" | null;
};

export type Instructivo = {
  numero: number;
  nombre: string;
  /** Solo dígitos, para wa.me. null si la venta no tiene celular. */
  telefono: string | null;
  /** Dónde entrar después, sin "https://". */
  espacio: string;
  tarjetas: InstructivoTarjeta[];
};

/** Pasos iguales para todos los productos (el código va aparte, destacado). */
export const pasosComunes = [
  "Acerca tu celular a la tarjeta, o escanea con la cámara el código QR de esta hoja.",
  "Toca «Dejarla lista».",
  "Entra con «Continuar con Google». Si no tienes Google, elige entrar con un código que te llega al correo.",
  "Escribe tu código de activación (el de este recuadro).",
  "Completa tus datos. Tú decides qué se muestra y qué no.",
] as const;

/** El paso extra de cada producto. */
export function pasoDelProducto(tipo: ProductKind, plan: InstructivoTarjeta["plan"]): string {
  switch (tipo) {
    case "presentacion":
      return "Agrega tu foto, tu WhatsApp y tus redes. Después acerca la tarjeta a otro celular y prueba «Guardar contacto».";
    case "sos":
      return "Te pediremos tu permiso para guardar datos de salud. Agrega al menos un contacto de emergencia y elige qué datos se ven.";
    case "mascota":
      return "Sube una foto de tu mascota y a quién llamar. Si alguna vez se pierde, activa el «Modo búsqueda» desde tu espacio.";
    case "conductor":
      return "Crea una clave de 6 a 8 números: se pedirá para ver tus documentos. No la anotes junto a la tarjeta.";
    case "recuerdo":
      return `${plan === "premium" ? "Tu plan es Premium. " : plan === "basico" ? "Tu plan es Básico. " : ""}Elige quién puede verlo: solo tú, con clave o todos. Incluye 3 años; te avisamos antes de que venza.`;
  }
}

/** "ABCD2345" → "ABCD-2345" (igual que lib/activation-code, sin importarlo en el cliente). */
function formato(codigo: string): string {
  return codigo.length === 8 ? `${codigo.slice(0, 4)}-${codigo.slice(4)}` : codigo;
}

/** Mensaje de WhatsApp con los mismos pasos (negritas con *asteriscos*). */
export function mensajeWhatsApp(inst: Instructivo, marca: string): string {
  const primerNombre = inst.nombre.trim().split(/\s+/)[0] ?? "";
  const pendientes = inst.tarjetas.filter((t) => t.codigo);
  const lineas: string[] = [
    `Hola${primerNombre ? `, ${primerNombre}` : ""} 👋 Gracias por tu compra en ${marca}.`,
    "",
    pendientes.length === 1 ? "Así dejas lista tu tarjeta:" : "Así dejas listas tus tarjetas:",
    "",
    "1. Acerca tu celular a la tarjeta y toca *Dejarla lista* (o abre el enlace de abajo).",
    "2. Entra con *Continuar con Google*, o con un código que te llega al correo.",
    "3. Escribe tu *código de activación*.",
    "4. Completa tus datos. Tú decides qué se muestra.",
  ];

  for (const t of pendientes) {
    lineas.push("", `*${t.producto}*`, `Código: *${formato(t.codigo!)}*`, `Enlace: ${t.activarUrl}`, pasoDelProducto(t.tipo, t.plan));
  }

  lineas.push(
    "",
    `Para cambiar algo después, entra a ${inst.espacio}`,
    "Cada código sirve una sola vez. No lo compartas.",
    "¿Dudas? Respóndenos aquí mismo y te ayudamos.",
  );
  return lineas.join("\n");
}
