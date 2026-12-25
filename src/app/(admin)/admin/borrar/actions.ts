"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminErrorMessage, requireAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/*
 * Borrar desde el panel. La base de datos borra los datos (y comprueba que
 * quien pide sea administrador); aquí se borran después los archivos de
 * Storage, con la clave secreta, porque Postgres no puede hacerlo.
 * Toda acción exige escribir BORRAR, para que no pase por un toque.
 */

export type BorrarState = { error?: string; ok?: string };

type Ruta = { bucket: string; path: string };
const BUCKETS = ["avatars", "vehicle-documents", "memories"] as const;
const PALABRA = "BORRAR";
const AVISO_ARCHIVOS = " Algunos archivos no se pudieron borrar; no se ven en ningún lado, pero siguen ocupando espacio.";

function confirmo(formData: FormData) {
  return String(formData.get("confirmar") ?? "").trim().toUpperCase() === PALABRA;
}

/** Borra archivos de Storage. Devuelve false si alguno falló. */
async function borrarArchivos(rutas: Ruta[]): Promise<boolean> {
  if (rutas.length === 0) return true;
  const storage = createAdminClient().storage;
  let ok = true;
  for (const bucket of BUCKETS) {
    const paths = rutas.filter((r) => r.bucket === bucket && r.path).map((r) => r.path);
    for (let n = 0; n < paths.length; n += 900) {
      const { error } = await storage.from(bucket).remove(paths.slice(n, n + 900));
      if (error) {
        console.error("[admin] borrar archivos", bucket, error.message);
        ok = false;
      }
    }
  }
  return ok;
}

/** Todos los archivos bajo una carpeta (y sus subcarpetas) de un bucket. */
async function listarCarpeta(bucket: string, carpeta: string, profundidad = 0): Promise<string[]> {
  if (profundidad > 4) return [];
  const storage = createAdminClient().storage.from(bucket);
  const out: string[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await storage.list(carpeta, { limit: 1000, offset });
    if (error || !data) break;
    for (const e of data) {
      const ruta = `${carpeta}/${e.name}`;
      // Las carpetas no tienen id.
      if (e.id) out.push(ruta);
      else out.push(...(await listarCarpeta(bucket, ruta, profundidad + 1)));
    }
    if (data.length < 1000) break;
  }
  return out;
}

function rutasDe(data: unknown): Ruta[] {
  const rutas = (data as { rutas?: unknown } | null)?.rutas;
  return Array.isArray(rutas) ? (rutas as Ruta[]) : [];
}

function revalidarPanel() {
  revalidatePath("/admin");
  revalidatePath("/admin/tarjetas");
  revalidatePath("/admin/ventas");
  revalidatePath("/admin/clientes");
}

export async function borrarTarjeta(_prev: BorrarState, formData: FormData): Promise<BorrarState> {
  await requireAdmin("/admin/tarjetas");
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: adminErrorMessage(undefined) };
  if (!confirmo(formData)) return { error: `Escribe ${PALABRA} para confirmar.` };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_borrar_tarjeta", { p_tag_id: id.data });
  if (error) {
    console.error("[admin] borrar tarjeta", error.code);
    return { error: adminErrorMessage(error.message) };
  }
  const archivosOk = await borrarArchivos(rutasDe(data));
  revalidarPanel();
  return { ok: "Listo, la tarjeta quedó borrada." + (archivosOk ? "" : AVISO_ARCHIVOS) };
}

export async function borrarLote(_prev: BorrarState, formData: FormData): Promise<BorrarState> {
  await requireAdmin("/admin/tarjetas");
  const lote = z.string().trim().min(1).max(60).safeParse(formData.get("lote"));
  if (!lote.success) return { error: adminErrorMessage("lote_invalido") };
  if (!confirmo(formData)) return { error: `Escribe ${PALABRA} para confirmar.` };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_borrar_lote", { p_lote: lote.data });
  if (error) {
    console.error("[admin] borrar lote", error.code);
    return { error: adminErrorMessage(error.message) };
  }
  const archivosOk = await borrarArchivos(rutasDe(data));
  revalidarPanel();
  redirect(`/admin/tarjetas?borrado=${encodeURIComponent(lote.data)}${archivosOk ? "" : "&archivos=0"}`);
}

export async function borrarVenta(_prev: BorrarState, formData: FormData): Promise<BorrarState> {
  await requireAdmin("/admin/ventas");
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: adminErrorMessage(undefined) };
  if (!confirmo(formData)) return { error: `Escribe ${PALABRA} para confirmar.` };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_borrar_venta", { p_order_id: id.data });
  if (error) {
    console.error("[admin] borrar venta", error.code);
    return { error: adminErrorMessage(error.message) };
  }
  revalidarPanel();
  redirect("/admin/ventas?borrada=1");
}

export async function borrarCliente(_prev: BorrarState, formData: FormData): Promise<BorrarState> {
  await requireAdmin("/admin/clientes");
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: adminErrorMessage(undefined) };
  if (!confirmo(formData)) return { error: `Escribe ${PALABRA} para confirmar.` };

  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_borrar_cliente", { p_user_id: id.data });
  if (error) {
    console.error("[admin] borrar cliente", error.code);
    return { error: adminErrorMessage(error.message) };
  }
  // Todos los archivos de la persona viven en la carpeta "<id>/" de cada bucket.
  let archivosOk = true;
  try {
    const rutas: Ruta[] = [];
    for (const bucket of BUCKETS) {
      for (const path of await listarCarpeta(bucket, id.data)) rutas.push({ bucket, path });
    }
    archivosOk = await borrarArchivos(rutas);
  } catch (e) {
    console.error("[admin] borrar archivos cliente", e instanceof Error ? e.message : "?");
    archivosOk = false;
  }
  revalidarPanel();
  return { ok: "Listo, la cuenta y todos sus datos quedaron borrados." + (archivosOk ? "" : AVISO_ARCHIVOS) };
}
