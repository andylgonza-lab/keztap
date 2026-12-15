import { z } from "zod";
import { normalizePhone } from "@/lib/phone";

/** Campos que se pueden mostrar al escanear (mismo listado que la base de datos). */
export const sosCampos = [
  "nombre",
  "edad",
  "grupo_sanguineo",
  "alergias",
  "condiciones_medicas",
  "medicamentos",
  "prevision_salud",
  "notas",
  "como_ayudar",
] as const;
export type SosCampo = (typeof sosCampos)[number];

export const sosCampoLabel: Record<SosCampo, string> = {
  nombre: "Nombre",
  edad: "Edad",
  grupo_sanguineo: "Grupo sanguíneo",
  alergias: "Alergias",
  condiciones_medicas: "Enfermedades o condiciones",
  medicamentos: "Medicamentos",
  prevision_salud: "Previsión de salud",
  notas: "Otras indicaciones",
  como_ayudar: "Cómo ayudarle",
};

/** Para quién es la pulsera. */
export const sosPara = ["propia", "cuidado", "condicion"] as const;
export type SosPara = (typeof sosPara)[number];

export const sosParaLabel: Record<SosPara, { titulo: string; detalle: string }> = {
  propia: { titulo: "Para mí", detalle: "Completa tus propios datos." },
  cuidado: {
    titulo: "Para alguien que cuido",
    detalle: "Por ejemplo, tu hijo, tu mamá o tu papá.",
  },
  condicion: {
    titulo: "Para un familiar con una condición especial",
    detalle: "Alzhéimer, autismo, epilepsia u otra. Podrás contar cómo ayudarle.",
  },
};

/** Frases de "Cómo ayudarle" (lista cerrada, igual que en la base de datos). */
export const comoAyudarOpciones = {
  desorientado: "Puede desorientarse o confundirse",
  no_responde: "Puede no responder si le hablan",
  hablar_calma: "Háblale con calma y en frases cortas",
  no_dejar_solo: "Quédate a su lado hasta que llegue su familia",
  no_tocar: "Pide permiso antes de tocarle",
  ruidos: "Le molestan los ruidos fuertes y las multitudes",
} as const;
export type ComoAyudar = keyof typeof comoAyudarOpciones;
const comoAyudarClaves = Object.keys(comoAyudarOpciones) as ComoAyudar[];

export const gruposSanguineos = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "desconocido"] as const;

export const MAX_CONTACTOS = 5;

/** Lo que ve quien escanea la pulsera (todo opcional según lo que el dueño marcó). */
export type SosData = {
  nombre?: string;
  edad?: number;
  grupo_sanguineo?: string;
  alergias?: string;
  condiciones_medicas?: string;
  medicamentos?: string;
  prevision_salud?: string;
  notas?: string;
  como_ayudar?: ComoAyudar[];
  como_ayudar_texto?: string;
  /** Fecha (ISO) desde que la familia la busca. Si no hay, no está en modo búsqueda. */
  buscando_desde?: string;
  contactos: { nombre: string; relacion?: string | null; telefono: string }[];
};

export type SosContacto = {
  nombre: string;
  relacion: string;
  telefono: string;
  visible: boolean;
};

export type SosFormValues = {
  nombre: string;
  fecha_nacimiento: string;
  grupo_sanguineo: string;
  alergias: string;
  condiciones_medicas: string;
  medicamentos: string;
  prevision_salud: string;
  notas: string;
  como_ayudar: ComoAyudar[];
  como_ayudar_texto: string;
  campos_visibles: SosCampo[];
  publicado: boolean;
  para: SosPara;
  consiento: boolean;
  contactos: SosContacto[];
};

export type SosFieldErrors = Partial<Record<keyof SosFormValues | `contacto_${number}`, string>>;

const largo = (max: number) => z.string().trim().max(max, `Usa un texto más corto (máximo ${max} caracteres).`);

const schema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre de quien usa la pulsera.").max(80, "Usa un nombre más corto."),
  fecha_nacimiento: z.union([
    z.literal(""),
    z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Revisa la fecha.")
      .refine((d) => {
        const t = Date.parse(`${d}T12:00:00Z`);
        return Number.isFinite(t) && d > "1900-01-01" && t <= Date.now();
      }, "Revisa la fecha de nacimiento."),
  ]),
  grupo_sanguineo: z.union([z.literal(""), z.enum(gruposSanguineos)]),
  alergias: largo(500),
  condiciones_medicas: largo(500),
  medicamentos: largo(500),
  prevision_salud: largo(80),
  notas: largo(500),
  como_ayudar_texto: largo(300),
});

/** Lee y valida el formulario de la pulsera SOS. */
export function parseSosForm(
  formData: FormData,
): { ok: true; values: SosFormValues } | { ok: false; values: SosFormValues; errors: SosFieldErrors } {
  const text = (k: string, max = 600) => String(formData.get(k) ?? "").slice(0, max);
  const campos = formData.getAll("campos_visibles").map(String);
  const paraRaw = String(formData.get("para") ?? "");
  const para: SosPara = (sosPara as readonly string[]).includes(paraRaw) ? (paraRaw as SosPara) : "propia";
  const ayudar = formData.getAll("como_ayudar").map(String);

  const contactos: SosContacto[] = [];
  for (let i = 0; i < MAX_CONTACTOS; i++) {
    const nombre = text(`contacto_${i}_nombre`, 120).trim();
    const telefono = text(`contacto_${i}_telefono`, 40).trim();
    const relacion = text(`contacto_${i}_relacion`, 60).trim();
    if (!nombre && !telefono && !relacion) continue;
    contactos.push({
      nombre,
      relacion,
      telefono,
      visible: formData.get(`contacto_${i}_visible`) === "on",
    });
  }

  const values: SosFormValues = {
    nombre: text("nombre", 120),
    fecha_nacimiento: text("fecha_nacimiento", 20),
    grupo_sanguineo: text("grupo_sanguineo", 20),
    alergias: text("alergias"),
    condiciones_medicas: text("condiciones_medicas"),
    medicamentos: text("medicamentos"),
    prevision_salud: text("prevision_salud", 120),
    notas: text("notas"),
    como_ayudar: comoAyudarClaves.filter((k) => ayudar.includes(k)),
    como_ayudar_texto: text("como_ayudar_texto", 400),
    campos_visibles: sosCampos.filter((c) => campos.includes(c)),
    publicado: formData.get("publicado") === "on",
    para,
    consiento: formData.get("consiento") === "on",
    contactos,
  };

  // "Cómo ayudarle" es solo para un familiar con una condición especial.
  if (para !== "condicion") {
    values.como_ayudar = [];
    values.como_ayudar_texto = "";
    values.campos_visibles = values.campos_visibles.filter((c) => c !== "como_ayudar");
  }

  const errors: SosFieldErrors = {};
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof SosFormValues;
      errors[key] ??= issue.message;
    }
  }

  contactos.forEach((c, i) => {
    if (!c.nombre) errors[`contacto_${i}`] = "Escribe el nombre de este contacto.";
    else if (c.nombre.length > 80) errors[`contacto_${i}`] = "Usa un nombre más corto.";
    else if (c.relacion.length > 40) errors[`contacto_${i}`] = "Usa una relación más corta (por ejemplo: Hija).";
    else if (!normalizePhone(c.telefono)) errors[`contacto_${i}`] = "Escribe un celular, por ejemplo 9 1234 5678.";
  });

  if (values.campos_visibles.includes("edad") && !values.fecha_nacimiento) {
    errors.fecha_nacimiento ??= "Para mostrar la edad, escribe la fecha de nacimiento.";
  }
  if (values.publicado && !contactos.some((c) => c.visible)) {
    errors.contactos = "Para mostrar la pulsera, agrega al menos un contacto visible. Es lo más útil en una emergencia.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, values, errors };
  values.contactos = contactos.map((c) => ({
    ...c,
    telefono: normalizePhone(c.telefono)!,
  }));
  return { ok: true, values };
}

/** ¿El formulario trae algún dato de salud? */
export function tieneDatosDeSalud(v: SosFormValues): boolean {
  return Boolean(
    v.grupo_sanguineo ||
    v.alergias ||
    v.condiciones_medicas ||
    v.medicamentos ||
    v.prevision_salud ||
    v.notas ||
    v.como_ayudar.length > 0 ||
    v.como_ayudar_texto.trim(),
  );
}

/** Solo las frases conocidas (defensa extra al leer datos públicos). */
export function limpiarComoAyudar(value: unknown): ComoAyudar[] {
  return Array.isArray(value) ? comoAyudarClaves.filter((k) => value.includes(k)) : [];
}
