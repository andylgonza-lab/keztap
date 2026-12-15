import { z } from "zod";

/**
 * Tarjeta de conductor: datos del vehículo y copias de sus documentos.
 *
 * Marco legal (revisado en diciembre de 2026): el permiso de circulación,
 * el SOAP y la revisión técnica se pueden mostrar en digital en un control
 * porque traen un código QR oficial que el fiscalizador revisa. El padrón
 * conviene llevarlo en papel. La licencia digital solo vale en la app
 * oficial Licencia Digital (Conaset). Por eso nunca prometemos validez
 * legal: guardamos una copia ordenada del documento oficial.
 */

export const docTipos = ["permiso_circulacion", "seguro_soap", "revision_tecnica", "padron"] as const;
export type DocTipo = (typeof docTipos)[number];

export const docInfo: Record<DocTipo, { label: string; ayuda: string; vence: boolean }> = {
  permiso_circulacion: {
    label: "Permiso de circulación",
    ayuda: "El PDF que te llegó al correo o que descargaste de tu municipalidad. Trae un código QR.",
    vence: true,
  },
  seguro_soap: {
    label: "SOAP",
    ayuda: "El certificado del seguro obligatorio que te mandó la aseguradora. Trae un código QR.",
    vence: true,
  },
  revision_tecnica: {
    label: "Revisión técnica",
    ayuda: "El certificado que te entregó la planta de revisión. Trae un código QR.",
    vence: true,
  },
  padron: {
    label: "Padrón",
    ayuda: "Una copia de respaldo. Carabineros recomienda llevar el original en el auto.",
    vence: false,
  },
};

/** Enlace a la licencia de conducir digital oficial (Conaset). */
export const LICENCIA_DIGITAL_URL = "https://licenciadigital.conaset.cl/";

/** Documentos: PDF o foto, hasta 10 MB (mismo límite que el bucket). */
export const DOC_MAX_BYTES = 10 * 1024 * 1024;
export const DOC_MIME = ["application/pdf", "image/jpeg", "image/png", "image/webp"] as const;
export type DocMime = (typeof DOC_MIME)[number];
export const DOC_EXT: Record<DocMime, string> = {
  "application/pdf": "pdf",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** Reconoce el tipo real del archivo por sus primeros bytes (no por su nombre). */
export function detectDocType(bytes: Uint8Array): DocMime | null {
  if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46 && bytes[4] === 0x2d) {
    return "application/pdf"; // %PDF-
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

/** Clave para abrir los documentos: 6 a 8 dígitos. */
export const CLAVE_PATTERN = /^[0-9]{6,8}$/;

/** "bb-bb 12" → "BBBB12". Patentes chilenas: letras y números, 5 a 8 caracteres. */
export function normalizarPatente(value: string): string {
  return value.toUpperCase().replace(/[^A-Z0-9]/g, "");
}
export const PATENTE_PATTERN = /^[A-Z0-9]{5,8}$/;

/** "BBBB12" → "BB·BB·12" para mostrar (solo formato, no cambia el dato). */
export function formatearPatente(p: string): string {
  return p.length === 6 ? `${p.slice(0, 2)}·${p.slice(2, 4)}·${p.slice(4)}` : p;
}

// ---------------------------------------------------------------------
// Vencimientos
// ---------------------------------------------------------------------

export type EstadoVencimiento = { estado: "vencido" | "por_vencer" | "al_dia"; dias: number };

/** Días que avisamos antes de que venza un documento. */
export const DIAS_AVISO = 30;

/** Fecha de hoy en Chile, como "AAAA-MM-DD". */
export function hoyEnChile(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(now);
}

/** Compara la fecha de vencimiento ("AAAA-MM-DD") con hoy en Chile. */
export function estadoVencimiento(fecha: string | null | undefined, hoy = hoyEnChile()): EstadoVencimiento | null {
  if (!fecha || !/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return null;
  const dias = Math.round((Date.parse(`${fecha}T00:00:00Z`) - Date.parse(`${hoy}T00:00:00Z`)) / 86_400_000);
  if (dias < 0) return { estado: "vencido", dias };
  if (dias <= DIAS_AVISO) return { estado: "por_vencer", dias };
  return { estado: "al_dia", dias };
}

/** "Vence hoy", "Vence en 12 días", "Venció hace 3 días", "Al día". */
export function textoVencimiento(v: EstadoVencimiento): string {
  if (v.estado === "vencido") return v.dias === -1 ? "Venció ayer" : `Venció hace ${-v.dias} días`;
  if (v.dias === 0) return "Vence hoy";
  if (v.estado === "por_vencer") return v.dias === 1 ? "Vence mañana" : `Vence en ${v.dias} días`;
  return "Al día";
}

const fechaLarga = new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", dateStyle: "long" });
/** "2027-03-31" → "31 de marzo de 2027". */
export function formatearFecha(fecha: string): string {
  return fechaLarga.format(new Date(`${fecha}T00:00:00Z`));
}

// ---------------------------------------------------------------------
// Formulario del vehículo
// ---------------------------------------------------------------------

export type VehiculoValues = { patente: string; marca: string; modelo: string; anio: string; color: string };
export type VehiculoErrors = Partial<Record<keyof VehiculoValues, string>>;

const limpio = (max: number) =>
  z
    .string()
    .transform((s) => s.replace(/[\u0000-\u001f\u007f]/g, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max, `Usa como máximo ${max} caracteres.`));

const vehiculoSchema = z.object({
  patente: z
    .string()
    .transform(normalizarPatente)
    .pipe(z.string().regex(PATENTE_PATTERN, "Escribe la patente como aparece en la placa, por ejemplo BBBB12.")),
  marca: limpio(40),
  modelo: limpio(60),
  anio: z
    .string()
    .trim()
    .refine((s) => s === "" || (/^\d{4}$/.test(s) && Number(s) >= 1950 && Number(s) <= 2100), "Escribe el año con 4 números."),
  color: limpio(30),
});

export function parseVehiculo(formData: FormData):
  | { ok: true; values: VehiculoValues; row: { patente: string; marca: string | null; modelo: string | null; anio: number | null; color: string | null } }
  | { ok: false; values: VehiculoValues; errors: VehiculoErrors } {
  const values: VehiculoValues = {
    patente: String(formData.get("patente") ?? ""),
    marca: String(formData.get("marca") ?? ""),
    modelo: String(formData.get("modelo") ?? ""),
    anio: String(formData.get("anio") ?? ""),
    color: String(formData.get("color") ?? ""),
  };
  const parsed = vehiculoSchema.safeParse(values);
  if (!parsed.success) {
    const errors: VehiculoErrors = {};
    for (const issue of parsed.error.issues) {
      const k = issue.path[0] as keyof VehiculoValues;
      errors[k] ??= issue.message;
    }
    return { ok: false, values, errors };
  }
  const d = parsed.data;
  return {
    ok: true,
    values: { ...d, anio: d.anio },
    row: { patente: d.patente, marca: d.marca || null, modelo: d.modelo || null, anio: d.anio ? Number(d.anio) : null, color: d.color || null },
  };
}

// ---------------------------------------------------------------------
// Lo que se muestra al abrir los documentos con la clave
// ---------------------------------------------------------------------

export type DocAbierto = {
  tipo: DocTipo;
  /** URL firmada que expira (o "#" en el ejemplo). */
  url: string;
  esPdf: boolean;
  vencimiento: string | null;
};

export type VehiculoAbierto = {
  patente: string;
  marca: string | null;
  modelo: string | null;
  anio: number | null;
  color: string | null;
  documentos: DocAbierto[];
};

/** Datos ficticios para el ejemplo en vivo (clave de ejemplo: 123456). */
export const DEMO_CLAVE = "123456";
export function demoVehiculo(hoy = hoyEnChile()): VehiculoAbierto {
  const sumar = (dias: number) => {
    const d = new Date(`${hoy}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + dias);
    return d.toISOString().slice(0, 10);
  };
  return {
    patente: "XXXX00",
    marca: "Marca de ejemplo",
    modelo: "Modelo",
    anio: 2019,
    color: "Gris",
    documentos: [
      { tipo: "permiso_circulacion", url: "#", esPdf: true, vencimiento: sumar(104) },
      { tipo: "seguro_soap", url: "#", esPdf: true, vencimiento: sumar(12) },
      { tipo: "revision_tecnica", url: "#", esPdf: true, vencimiento: sumar(-3) },
      { tipo: "padron", url: "#", esPdf: false, vencimiento: null },
    ],
  };
}
