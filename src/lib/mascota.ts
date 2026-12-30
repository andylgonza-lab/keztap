import { z } from "zod";
import { assetPath } from "@/config/deploy";
import { normalizePhone } from "@/lib/phone";
import { MAX_CONTACTOS, type SosContacto } from "@/lib/sos";

export const especies = ["perro", "gato", "otro"] as const;
export type Especie = (typeof especies)[number];
export const especieLabel: Record<Especie, string> = { perro: "Perro", gato: "Gato", otro: "Otra" };

export const sexos = ["macho", "hembra"] as const;
export type Sexo = (typeof sexos)[number];

/** Lo que ve quien escanea la placa (lista explícita, igual que perfil_publico_mascota). */
export type PetData = {
  nombre?: string;
  especie?: Especie;
  raza?: string;
  color?: string;
  sexo?: Sexo;
  sector?: string;
  cuidados?: string;
  salud?: string;
  tiene_microchip?: boolean;
  recompensa?: boolean;
  /** URL pública de la foto (ya resuelta). */
  fotoUrl?: string | null;
  /** Fecha (ISO) desde que la buscan. Si no hay, no está en modo búsqueda. */
  buscando_desde?: string;
  contactos: { nombre: string; relacion?: string | null; telefono: string }[];
};

export type PetFormValues = {
  nombre: string;
  especie: Especie;
  raza: string;
  color: string;
  sexo: "" | Sexo;
  sector: string;
  cuidados: string;
  salud: string;
  /** "" = no indicar. */
  tiene_microchip: "" | "si" | "no";
  recompensa: boolean;
  publicado: boolean;
  contactos: SosContacto[];
};

export type PetFieldErrors = Partial<Record<keyof PetFormValues | "foto" | `contacto_${number}`, string>>;

const largo = (max: number) => z.string().trim().max(max, `Usa un texto más corto (máximo ${max} caracteres).`);

const schema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre de tu mascota.").max(40, "Usa un nombre más corto."),
  raza: largo(60),
  color: largo(80),
  sector: largo(60),
  cuidados: largo(400),
  salud: largo(400),
});

/** Lee y valida el formulario de la placa de mascota. */
export function parsePetForm(formData: FormData):
  | { ok: true; values: PetFormValues }
  | { ok: false; values: PetFormValues; errors: PetFieldErrors } {
  const text = (k: string, max = 500) => String(formData.get(k) ?? "").slice(0, max);
  const pick = <T extends string>(k: string, list: readonly T[], fallback: T | ""): T | "" => {
    const raw = text(k, 20);
    return (list as readonly string[]).includes(raw) ? (raw as T) : fallback;
  };

  const contactos: SosContacto[] = [];
  for (let i = 0; i < MAX_CONTACTOS; i++) {
    const nombre = text(`contacto_${i}_nombre`, 120).trim();
    const telefono = text(`contacto_${i}_telefono`, 40).trim();
    const relacion = text(`contacto_${i}_relacion`, 60).trim();
    if (!nombre && !telefono && !relacion) continue;
    contactos.push({ nombre, relacion, telefono, visible: formData.get(`contacto_${i}_visible`) === "on" });
  }

  const chip = text("tiene_microchip", 5);
  const values: PetFormValues = {
    nombre: text("nombre", 80),
    especie: (pick("especie", especies, "perro") || "perro") as Especie,
    raza: text("raza", 100),
    color: text("color", 120),
    sexo: pick("sexo", sexos, ""),
    sector: text("sector", 100),
    cuidados: text("cuidados"),
    salud: text("salud"),
    tiene_microchip: chip === "si" || chip === "no" ? chip : "",
    recompensa: formData.get("recompensa") === "on",
    publicado: formData.get("publicado") === "on",
    contactos,
  };

  const errors: PetFieldErrors = {};
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof PetFormValues;
      errors[key] ??= issue.message;
    }
  }

  contactos.forEach((c, i) => {
    if (!c.nombre) errors[`contacto_${i}`] = "Escribe el nombre de este contacto.";
    else if (c.nombre.length > 80) errors[`contacto_${i}`] = "Usa un nombre más corto.";
    else if (c.relacion.length > 40) errors[`contacto_${i}`] = "Usa una relación más corta (por ejemplo: Dueña).";
    else if (!normalizePhone(c.telefono)) errors[`contacto_${i}`] = "Escribe un celular, por ejemplo 9 1234 5678.";
  });

  if (values.publicado && !contactos.some((c) => c.visible)) {
    errors.contactos = "Para mostrar la placa, agrega al menos un contacto visible. Así pueden avisarte si la encuentran.";
  }

  if (Object.keys(errors).length > 0) return { ok: false, values, errors };
  values.contactos = contactos.map((c) => ({ ...c, telefono: normalizePhone(c.telefono)! }));
  return { ok: true, values };
}

/** Datos públicos de ejemplo (ficticios) para la demo. */
export const demoPet: PetData = {
  nombre: "Toby",
  especie: "perro",
  raza: "Quiltro",
  color: "Café con una mancha blanca en el pecho",
  sexo: "macho",
  sector: "Ñuñoa",
  cuidados: "Es asustadizo: no lo persigas, llámalo por su nombre y agáchate.",
  tiene_microchip: true,
  recompensa: true,
  fotoUrl: assetPath("/ejemplos/toby.webp"),
  contactos: [
    { nombre: "Valentina Soto", relacion: "Dueña", telefono: "+56 9 0000 0003" },
    { nombre: "Diego Soto", relacion: "Dueño", telefono: "+56 9 0000 0004" },
  ],
};
