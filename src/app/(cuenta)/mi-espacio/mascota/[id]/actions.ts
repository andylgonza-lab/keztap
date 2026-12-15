"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { AVATAR_MAX_BYTES, detectImageType } from "@/lib/card-schema";
import { parsePetForm, type PetFieldErrors, type PetFormValues } from "@/lib/mascota";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";

export type PetFormState = {
  ok?: boolean;
  message?: string;
  errors?: PetFieldErrors;
  values?: PetFormValues;
  /** Ruta de la foto guardada (en el bucket público "avatars"). */
  fotoPath?: string | null;
};

const GENERIC_ERROR = "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

/** Guarda la placa de la mascota (ficha, foto y contactos). */
export async function guardarMascota(prev: PetFormState, formData: FormData): Promise<PetFormState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { ...prev, ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`guardar-mascota:${user.id}`, 30, 10 * 60 * 1000)) {
    return { ...prev, ok: false, message: "Guardaste muchas veces seguidas. Espera unos minutos y vuelve a intentar." };
  }

  const parsed = parsePetForm(formData);
  if (!parsed.ok) {
    return { ok: false, values: parsed.values, errors: parsed.errors, fotoPath: prev.fotoPath, message: "Revisa los campos marcados." };
  }
  const v = parsed.values;

  const supabase = await createClient();
  const { data: tag } = await supabase.from("tags").select("id, tipo").eq("id", tagId).eq("owner_id", user.id).maybeSingle();
  if (!tag || tag.tipo !== "mascota") return { ...prev, ok: false, message: GENERIC_ERROR };

  const { data: existing } = await supabase.from("pet_profiles").select("foto_path").eq("tag_id", tagId).maybeSingle();

  // --- Foto (misma regla que la tarjeta: carpeta del dueño, máx. 2 MB) ---
  let fotoPath: string | null = existing?.foto_path ?? null;
  const oldFoto = fotoPath;
  const file = formData.get("foto");
  if (file instanceof File && file.size > 0) {
    if (file.size > AVATAR_MAX_BYTES) {
      return { ok: false, values: v, fotoPath, errors: { foto: "La foto pesa más de 2 MB. Prueba con una más liviana." } };
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = detectImageType(bytes);
    if (!kind) return { ok: false, values: v, fotoPath, errors: { foto: "Usa una foto en formato JPG, PNG o WebP." } };
    const path = `${user.id}/mascota-${tagId}-${crypto.randomUUID()}.${kind}`;
    const { error: upErr } = await supabase.storage
      .from("avatars")
      .upload(path, bytes, { contentType: MIME[kind], upsert: false, cacheControl: "31536000" });
    if (upErr) {
      console.error("[mascota] foto", upErr.message);
      return { ok: false, values: v, fotoPath, message: GENERIC_ERROR };
    }
    fotoPath = path;
  } else if (formData.get("quitar_foto") === "on") {
    fotoPath = null;
  }

  const { error } = await supabase.rpc("guardar_perfil_mascota", {
    p_tag_id: tagId,
    p_datos: {
      nombre: v.nombre.trim(),
      especie: v.especie,
      raza: v.raza,
      color: v.color,
      sexo: v.sexo,
      sector: v.sector,
      cuidados: v.cuidados,
      salud: v.salud,
      tiene_microchip: v.tiene_microchip === "" ? null : v.tiene_microchip === "si",
      recompensa: v.recompensa,
      foto_path: fotoPath ?? "",
      publicado: v.publicado,
    },
    p_contactos: v.contactos,
  });

  if (error) {
    console.error("[mascota] guardar", error.code, error.message);
    // La foto nueva no quedó asociada: se borra.
    if (fotoPath && fotoPath !== oldFoto) await supabase.storage.from("avatars").remove([fotoPath]);
    return { ok: false, values: v, fotoPath: oldFoto, message: GENERIC_ERROR };
  }

  // Borra la foto anterior si se cambió o se quitó (solo de su propia carpeta).
  if (oldFoto && oldFoto !== fotoPath && oldFoto.startsWith(`${user.id}/`)) {
    await supabase.storage.from("avatars").remove([oldFoto]);
  }

  revalidatePath("/mi-espacio");
  revalidatePath(`/mi-espacio/mascota/${tagId}`);
  return {
    ok: true,
    values: v,
    fotoPath,
    message: v.publicado ? "Listo, ya quedó guardado. La placa ya muestra estos datos." : "Listo, ya quedó guardado. La placa todavía no muestra datos.",
  };
}

export type BusquedaMascotaState = { error?: string };

/** Activa o apaga el modo búsqueda de la mascota. */
export async function cambiarBusquedaMascota(_prev: BusquedaMascotaState, formData: FormData): Promise<BusquedaMascotaState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { error: GENERIC_ERROR };
  if (!rateLimit(`busqueda-mascota:${user.id}`, 20, 10 * 60 * 1000)) {
    return { error: "Lo cambiaste muchas veces seguidas. Espera unos minutos y vuelve a intentar." };
  }
  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_modo_busqueda_mascota", { p_tag_id: tagId, p_activo: formData.get("activo") === "1" });
  if (error) {
    console.error("[mascota] busqueda", error.code, error.message);
    if (error.message === "no_publicada") {
      return { error: "Para activar el modo búsqueda, la placa tiene que estar mostrando sus datos. Marca “Mostrar la placa” y guarda." };
    }
    return { error: GENERIC_ERROR };
  }
  revalidatePath("/mi-espacio");
  revalidatePath(`/mi-espacio/mascota/${tagId}`);
  return {};
}
