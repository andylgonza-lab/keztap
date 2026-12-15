"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import {
  CLAVE_PATTERN,
  DOC_EXT,
  DOC_MAX_BYTES,
  detectDocType,
  docInfo,
  docTipos,
  parseVehiculo,
  type DocTipo,
  type VehiculoErrors,
  type VehiculoValues,
} from "@/lib/conductor";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";

const GENERIC_ERROR = "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";
const MUCHOS = "Guardaste muchas veces seguidas. Espera unos minutos y vuelve a intentar.";
const BUCKET = "vehicle-documents";

type Supabase = Awaited<ReturnType<typeof createClient>>;

/** La tarjeta de conductor del usuario y su vehículo (si ya existe). RLS: solo lo suyo. */
async function cargar(supabase: Supabase, userId: string, tagId: string) {
  const { data: tag } = await supabase.from("tags").select("id, tipo").eq("id", tagId).eq("owner_id", userId).maybeSingle();
  if (!tag || tag.tipo !== "conductor") return null;
  const { data: veh } = await supabase.from("vehicles").select("id").eq("tag_id", tagId).maybeSingle();
  return { vehicleId: (veh?.id as string | undefined) ?? null };
}

function refrescar(tagId: string) {
  revalidatePath("/mi-espacio");
  revalidatePath(`/mi-espacio/conductor/${tagId}`);
}

// ---------------------------------------------------------------------
// Vehículo
// ---------------------------------------------------------------------

export type VehiculoState = { ok?: boolean; message?: string; errors?: VehiculoErrors; values?: VehiculoValues };

export async function guardarVehiculo(prev: VehiculoState, formData: FormData): Promise<VehiculoState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { ...prev, ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`vehiculo:${user.id}`, 30, 10 * 60 * 1000)) return { ...prev, ok: false, message: MUCHOS };

  const parsed = parseVehiculo(formData);
  if (!parsed.ok) return { ok: false, values: parsed.values, errors: parsed.errors, message: "Revisa los campos marcados." };

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, tagId);
  if (!ctx) return { ok: false, values: parsed.values, message: GENERIC_ERROR };

  const { error } = ctx.vehicleId
    ? await supabase.from("vehicles").update(parsed.row).eq("id", ctx.vehicleId)
    : await supabase.from("vehicles").insert({ ...parsed.row, tag_id: tagId, owner_id: user.id });
  if (error) {
    console.error("[conductor] vehiculo", error.code, error.message);
    return { ok: false, values: parsed.values, message: GENERIC_ERROR };
  }

  refrescar(tagId);
  return { ok: true, values: parsed.values, message: "Listo, ya quedó guardado." };
}

// ---------------------------------------------------------------------
// Clave
// ---------------------------------------------------------------------

export type ClaveFormState = { ok?: boolean; message?: string; error?: "clave" | "confirmar" };

export async function guardarClave(_prev: ClaveFormState, formData: FormData): Promise<ClaveFormState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`clave-dueno:${user.id}`, 10, 10 * 60 * 1000)) {
    return { ok: false, message: "Cambiaste la clave muchas veces seguidas. Espera unos minutos y vuelve a intentar." };
  }

  const clave = String(formData.get("clave") ?? "").trim();
  const confirmar = String(formData.get("confirmar") ?? "").trim();
  if (!CLAVE_PATTERN.test(clave)) return { ok: false, error: "clave", message: "La clave debe tener entre 6 y 8 números." };
  if (/^(\d)\1+$/.test(clave) || "0123456789".includes(clave) || "9876543210".includes(clave)) {
    return { ok: false, error: "clave", message: "Esa clave es muy fácil de adivinar. Evita números repetidos o seguidos." };
  }
  if (clave !== confirmar) return { ok: false, error: "confirmar", message: "Las dos claves no coinciden. Escríbelas otra vez." };

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, tagId);
  if (!ctx?.vehicleId) return { ok: false, message: "Primero guarda los datos de tu vehículo." };

  const { error } = await supabase.rpc("establecer_pin_vehiculo", { p_vehicle_id: ctx.vehicleId, p_pin: clave });
  if (error) {
    console.error("[conductor] clave", error.code);
    return { ok: false, message: GENERIC_ERROR };
  }

  refrescar(tagId);
  return { ok: true, message: "Listo, tu clave quedó guardada. Anótala en un lugar seguro: nosotros no podemos verla." };
}

// ---------------------------------------------------------------------
// Documentos (el archivo lo sube el navegador directo a la carpeta privada;
// aquí se revisa y se registra)
// ---------------------------------------------------------------------

export type DocResult = { ok: boolean; message: string };

type DocInput = { tagId: string; tipo: string; vencimiento: string; path?: string | null; nombre?: string | null };

export async function guardarDocumento(input: DocInput): Promise<DocResult> {
  const user = await requireUser();
  const { tagId, tipo } = input;
  const path = input.path ?? null;
  const supabase = await createClient();
  const descartar = async () => {
    if (path && path.startsWith(`${user.id}/`)) await supabase.storage.from(BUCKET).remove([path]);
  };

  if (!UUID_PATTERN.test(tagId) || !(docTipos as readonly string[]).includes(tipo)) {
    await descartar();
    return { ok: false, message: GENERIC_ERROR };
  }
  if (!rateLimit(`documento:${user.id}`, 40, 10 * 60 * 1000)) {
    await descartar();
    return { ok: false, message: MUCHOS };
  }
  const docTipo = tipo as DocTipo;

  const vencimiento = docInfo[docTipo].vence ? input.vencimiento.trim() : "";
  if (vencimiento && !esFechaValida(vencimiento)) {
    await descartar();
    return { ok: false, message: "Revisa la fecha de vencimiento." };
  }

  const ctx = await cargar(supabase, user.id, tagId);
  if (!ctx?.vehicleId) {
    await descartar();
    return { ok: false, message: "Primero guarda los datos de tu vehículo." };
  }

  const { data: actual } = await supabase
    .from("vehicle_documents")
    .select("id, storage_path")
    .eq("vehicle_id", ctx.vehicleId)
    .eq("tipo", docTipo)
    .maybeSingle();

  // Solo cambiar la fecha.
  if (!path) {
    if (!actual) return { ok: false, message: "Elige el archivo del documento." };
    const { error } = await supabase
      .from("vehicle_documents")
      .update({ fecha_vencimiento: vencimiento || null })
      .eq("id", actual.id);
    if (error) {
      console.error("[conductor] fecha", error.code);
      return { ok: false, message: GENERIC_ERROR };
    }
    refrescar(tagId);
    return { ok: true, message: "Listo, ya quedó guardado." };
  }

  // Archivo nuevo: tiene que estar en la carpeta de este vehículo y ser un PDF o una foto de verdad.
  const rutaEsperada = new RegExp(`^${user.id}/${ctx.vehicleId}/${docTipo}-[0-9a-f-]{36}\\.(pdf|jpg|png|webp)$`);
  if (!rutaEsperada.test(path)) {
    await descartar();
    return { ok: false, message: GENERIC_ERROR };
  }
  const { data: blob, error: dlErr } = await supabase.storage.from(BUCKET).download(path);
  if (dlErr || !blob) {
    console.error("[conductor] revisar archivo", dlErr?.message);
    await descartar();
    return { ok: false, message: GENERIC_ERROR };
  }
  const mime = detectDocType(new Uint8Array(await blob.slice(0, 16).arrayBuffer()));
  if (!mime || blob.size > DOC_MAX_BYTES || !path.endsWith(`.${DOC_EXT[mime]}`)) {
    await descartar();
    return { ok: false, message: "Usa un PDF o una foto (JPG, PNG o WebP) de hasta 10 MB." };
  }

  const fila = {
    storage_path: path,
    mime_type: mime,
    tamano_bytes: blob.size,
    nombre_archivo: limpiarNombre(input.nombre),
    fecha_vencimiento: vencimiento || null,
  };
  const { error } = actual
    ? await supabase.from("vehicle_documents").update(fila).eq("id", actual.id)
    : await supabase.from("vehicle_documents").insert({ ...fila, vehicle_id: ctx.vehicleId, owner_id: user.id, tipo: docTipo });
  if (error) {
    console.error("[conductor] documento", error.code, error.message);
    await descartar();
    return { ok: false, message: GENERIC_ERROR };
  }

  // El archivo anterior ya no se usa.
  if (actual && actual.storage_path !== path && actual.storage_path.startsWith(`${user.id}/`)) {
    await supabase.storage.from(BUCKET).remove([actual.storage_path]);
  }

  refrescar(tagId);
  return { ok: true, message: `Listo, tu ${docInfo[docTipo].label} quedó guardado.` };
}

export async function borrarDocumento(input: { tagId: string; tipo: string }): Promise<DocResult> {
  const user = await requireUser();
  if (!UUID_PATTERN.test(input.tagId) || !(docTipos as readonly string[]).includes(input.tipo)) {
    return { ok: false, message: GENERIC_ERROR };
  }
  if (!rateLimit(`documento:${user.id}`, 40, 10 * 60 * 1000)) return { ok: false, message: MUCHOS };

  const supabase = await createClient();
  const ctx = await cargar(supabase, user.id, input.tagId);
  if (!ctx?.vehicleId) return { ok: false, message: GENERIC_ERROR };

  const { data: borrado, error } = await supabase
    .from("vehicle_documents")
    .delete()
    .eq("vehicle_id", ctx.vehicleId)
    .eq("tipo", input.tipo)
    .select("storage_path")
    .maybeSingle();
  if (error) {
    console.error("[conductor] borrar", error.code);
    return { ok: false, message: GENERIC_ERROR };
  }
  if (borrado?.storage_path?.startsWith(`${user.id}/`)) {
    await supabase.storage.from(BUCKET).remove([borrado.storage_path]);
  }

  refrescar(input.tagId);
  return { ok: true, message: "Listo, el documento se borró." };
}

function esFechaValida(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  const anio = d.getUTCFullYear();
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s && anio >= 2000 && anio <= 2100;
}

function limpiarNombre(nombre: string | null | undefined): string | null {
  const n = (nombre ?? "").replace(/[\u0000-\u001f\u007f/\\]/g, "").trim().slice(0, 120);
  return n || null;
}
