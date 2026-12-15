"use server";

import { revalidatePath } from "next/cache";
import { legalVersions } from "@/config/legal";
import { requireUser } from "@/lib/auth";
import { rateLimit } from "@/lib/rate-limit";
import { parseSosForm, tieneDatosDeSalud, type SosFieldErrors, type SosFormValues } from "@/lib/sos";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";

export type SosFormState = {
  ok?: boolean;
  message?: string;
  errors?: SosFieldErrors;
  values?: SosFormValues;
  /** true si ya hay consentimiento vigente guardado. */
  consentido?: boolean;
};

const GENERIC_ERROR = "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";

/** Guarda la pulsera SOS completa (datos, autorización, qué se muestra y contactos). */
export async function guardarSos(prev: SosFormState, formData: FormData): Promise<SosFormState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { ...prev, ok: false, message: GENERIC_ERROR };
  if (!rateLimit(`guardar-sos:${user.id}`, 30, 10 * 60 * 1000)) {
    return {
      ...prev,
      ok: false,
      message: "Guardaste muchas veces seguidas. Espera unos minutos y vuelve a intentar.",
    };
  }

  const parsed = parseSosForm(formData);
  if (!parsed.ok) {
    return {
      ok: false,
      values: parsed.values,
      errors: parsed.errors,
      consentido: prev.consentido,
      message: "Revisa los campos marcados.",
    };
  }
  const v = parsed.values;
  const consentido = prev.consentido === true;

  // Sin autorización (guardada o marcada ahora) no se guardan datos de salud ni se muestra la pulsera.
  if (!consentido && !v.consiento && (tieneDatosDeSalud(v) || v.publicado)) {
    return {
      ok: false,
      values: v,
      consentido,
      errors: {
        consiento: "Para guardar datos de salud o mostrar la pulsera, necesitamos tu autorización.",
      },
      message: "Falta tu autorización para los datos de salud.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("guardar_perfil_sos", {
    p_tag_id: tagId,
    p_datos: {
      para: v.para,
      nombre: v.nombre.trim(),
      fecha_nacimiento: v.fecha_nacimiento,
      grupo_sanguineo: v.grupo_sanguineo,
      alergias: v.alergias,
      condiciones_medicas: v.condiciones_medicas,
      medicamentos: v.medicamentos,
      prevision_salud: v.prevision_salud,
      notas: v.notas,
      como_ayudar: v.como_ayudar,
      como_ayudar_texto: v.como_ayudar_texto,
      campos_visibles: v.campos_visibles,
      publicado: v.publicado,
    },
    p_contactos: v.contactos,
    p_consiento: v.consiento,
    p_version: legalVersions.consentimiento_salud,
  });

  if (error) {
    console.error("[sos] guardar", error.code, error.message);
    if (error.message === "falta_consentimiento") {
      return {
        ok: false,
        values: v,
        consentido,
        errors: {
          consiento: "Para guardar datos de salud o mostrar la pulsera, necesitamos tu autorización.",
        },
      };
    }
    return { ok: false, values: v, consentido, message: GENERIC_ERROR };
  }

  revalidatePath("/mi-espacio");
  revalidatePath(`/mi-espacio/sos/${tagId}`);
  return {
    ok: true,
    values: { ...v, consiento: false },
    consentido: consentido || v.consiento,
    message: v.publicado
      ? "Listo, ya quedó guardado. Tu pulsera ya muestra estos datos."
      : "Listo, ya quedó guardado. Tu pulsera todavía no muestra datos.",
  };
}

export type RetirarState = { error?: string; ok?: boolean };

/** Retira la autorización: borra los datos de salud y deja de mostrar la pulsera. */
export async function retirarConsentimiento(_prev: RetirarState, formData: FormData): Promise<RetirarState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { error: GENERIC_ERROR };

  const supabase = await createClient();
  const { data: perfil } = await supabase
    .from("sos_profiles")
    .select("id")
    .eq("tag_id", tagId)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!perfil) return { error: GENERIC_ERROR };

  const { error } = await supabase.rpc("revocar_consentimiento_sos", {
    p_sos_profile_id: perfil.id,
  });
  if (error) {
    console.error("[sos] revocar", error.code);
    return { error: GENERIC_ERROR };
  }
  revalidatePath("/mi-espacio");
  revalidatePath(`/mi-espacio/sos/${tagId}`);
  return { ok: true };
}

export type BusquedaState = { error?: string };

/** Activa o apaga el modo búsqueda (la familia avisa que la persona está perdida). */
export async function cambiarBusqueda(_prev: BusquedaState, formData: FormData): Promise<BusquedaState> {
  const user = await requireUser();
  const tagId = String(formData.get("tag_id") ?? "");
  if (!UUID_PATTERN.test(tagId)) return { error: GENERIC_ERROR };
  if (!rateLimit(`busqueda-sos:${user.id}`, 20, 10 * 60 * 1000)) {
    return {
      error: "Lo cambiaste muchas veces seguidas. Espera unos minutos y vuelve a intentar.",
    };
  }
  const activo = formData.get("activo") === "1";

  const supabase = await createClient();
  const { error } = await supabase.rpc("cambiar_modo_busqueda", {
    p_tag_id: tagId,
    p_activo: activo,
  });
  if (error) {
    console.error("[sos] busqueda", error.code, error.message);
    if (error.message === "no_publicada") {
      return {
        error:
          "Para activar el modo búsqueda, la pulsera tiene que estar mostrando sus datos. Marca “Mostrar mi pulsera” y guarda.",
      };
    }
    return { error: GENERIC_ERROR };
  }
  revalidatePath("/mi-espacio");
  revalidatePath(`/mi-espacio/sos/${tagId}`);
  return {};
}
