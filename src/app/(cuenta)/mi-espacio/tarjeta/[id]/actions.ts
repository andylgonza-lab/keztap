"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { AVATAR_MAX_BYTES, detectImageType, parseCardForm, type CardFieldErrors, type CardFormValues } from "@/lib/card-schema";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";

export type CardFormState = {
  ok?: boolean;
  message?: string;
  errors?: CardFieldErrors;
  values?: CardFormValues;
  avatarPath?: string | null;
};

const GENERIC_ERROR = "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";
const MIME = { jpg: "image/jpeg", png: "image/png", webp: "image/webp" } as const;

/** Guarda los datos de la tarjeta de presentación (y la foto, si viene). */
export async function guardarTarjeta(prev: CardFormState, formData: FormData): Promise<CardFormState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { ...prev, ok: false, message: GENERIC_ERROR };

  if (!rateLimit(`guardar:${user.id}`, 30, 10 * 60 * 1000)) {
    return { ...prev, ok: false, message: "Guardaste muchas veces seguidas. Espera unos minutos y vuelve a intentar." };
  }

  const parsed = parseCardForm(formData);
  if (!parsed.ok) {
    return { ok: false, errors: parsed.errors, values: parsed.values, avatarPath: prev.avatarPath, message: "Revisa los campos marcados." };
  }

  const supabase = await createClient();

  // ¿La tarjeta es suya y de presentación? (RLS lo vuelve a exigir al guardar.)
  const { data: tag } = await supabase
    .from("tags")
    .select("id, tipo")
    .eq("id", tagId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!tag || tag.tipo !== "presentacion") return { ...prev, ok: false, message: GENERIC_ERROR };

  const { data: existing } = await supabase
    .from("card_profiles")
    .select("id, avatar_path")
    .eq("tag_id", tagId)
    .maybeSingle();

  // --- Foto ---
  let avatarPath: string | null = existing?.avatar_path ?? null;
  const oldAvatar = avatarPath;
  const file = formData.get("foto");
  const removePhoto = formData.get("quitar_foto") === "on";

  if (file instanceof File && file.size > 0) {
    if (file.size > AVATAR_MAX_BYTES) {
      return { ok: false, values: parsed.values, avatarPath, errors: { foto: "La foto pesa más de 2 MB. Prueba con una más liviana." } };
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = detectImageType(bytes);
    if (!kind) {
      return { ok: false, values: parsed.values, avatarPath, errors: { foto: "Usa una foto en formato JPG, PNG o WebP." } };
    }
    const path = `${user.id}/${tagId}-${crypto.randomUUID()}.${kind}`;
    const { error: upErr } = await supabase.storage
      .from("avatars")
      .upload(path, bytes, { contentType: MIME[kind], upsert: false, cacheControl: "31536000" });
    if (upErr) {
      console.error("[guardar] avatar upload", upErr.message);
      return { ok: false, values: parsed.values, avatarPath, message: GENERIC_ERROR };
    }
    avatarPath = path;
  } else if (removePhoto) {
    avatarPath = null;
  }

  const row = { ...parsed.row, avatar_path: avatarPath };
  const { error } = existing
    ? await supabase.from("card_profiles").update(row).eq("id", existing.id)
    : await supabase.from("card_profiles").insert({ ...row, tag_id: tagId, owner_id: user.id });

  if (error) {
    console.error("[guardar] card_profiles", error.code);
    return { ok: false, values: parsed.values, avatarPath: oldAvatar, message: GENERIC_ERROR };
  }

  // Borra la foto anterior si se cambió o se quitó (solo de su propia carpeta).
  if (oldAvatar && oldAvatar !== avatarPath && oldAvatar.startsWith(`${user.id}/`)) {
    await supabase.storage.from("avatars").remove([oldAvatar]);
  }

  revalidatePath("/mi-espacio");
  return { ok: true, values: parsed.values, avatarPath, message: "Listo, ya quedó guardado." };
}
