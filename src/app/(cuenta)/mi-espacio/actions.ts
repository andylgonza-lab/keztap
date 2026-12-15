"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { recordAccountConsents } from "@/lib/consents";
import { rateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";
import { normalizeActivationCode, parseSlugInput, UUID_PATTERN } from "@/lib/tags";

const GENERIC_ERROR = "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";

export type ActivateState = { error?: string; slug?: string };

/** Deja lista una tarjeta: la asocia a la persona con el código del empaque. */
export async function activarTarjeta(_prev: ActivateState, formData: FormData): Promise<ActivateState> {
  const user = await requireUser();
  const rawSlug = String(formData.get("tarjeta") ?? "").slice(0, 300);
  const slug = parseSlugInput(rawSlug);
  const code = normalizeActivationCode(String(formData.get("codigo") ?? "").slice(0, 64));

  if (!slug) {
    return {
      slug: rawSlug,
      error: "No reconocimos esa tarjeta. Pega el enlace que aparece al acercar el celular a tu tarjeta.",
    };
  }
  if (!code) return { slug: rawSlug, error: "Ese código no es correcto. Revísalo y vuelve a intentar." };
  if (!rateLimit(`activar:${user.id}`, 10, 10 * 60 * 1000)) {
    return { slug: rawSlug, error: "Hiciste varios intentos seguidos. Espera unos minutos y vuelve a intentar." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("activar_tag", { p_slug: slug, p_codigo: code });
  if (error) {
    console.error("[activar] rpc", error.code);
    return { slug: rawSlug, error: GENERIC_ERROR };
  }

  switch (data) {
    case "ok": {
      const { data: tag } = await supabase.from("tags").select("id, tipo").eq("slug", slug).maybeSingle();
      revalidatePath("/mi-espacio");
      if (tag?.tipo === "presentacion") redirect(`/mi-espacio/tarjeta/${tag.id}?nueva=1`);
      if (tag?.tipo === "sos") redirect(`/mi-espacio/sos/${tag.id}?nueva=1`);
      if (tag?.tipo === "mascota") redirect(`/mi-espacio/mascota/${tag.id}?nueva=1`);
      if (tag?.tipo === "conductor") redirect(`/mi-espacio/conductor/${tag.id}?nueva=1`);
      if (tag?.tipo === "recuerdo") redirect(`/mi-espacio/recuerdo/${tag.id}?nueva=1`);
      redirect("/mi-espacio?lista=1");
    }
    case "bloqueado":
      return {
        slug: rawSlug,
        error: "Por seguridad, esta tarjeta quedó en pausa por 30 minutos después de varios intentos. Vuelve a intentar más tarde.",
      };
    case "no_autenticado":
      redirect("/ingresar?next=/mi-espacio");
    default:
      // "invalido": no decimos si falló la tarjeta o el código (así nadie puede adivinar).
      return {
        slug: rawSlug,
        error: "Ese código no es correcto o la tarjeta ya está lista en otra cuenta. Revísalo y vuelve a intentar.",
      };
  }
}

/** Reportar una tarjeta como perdida (deja de mostrar datos) o volver a activarla. */
export async function cambiarEstadoTarjeta(formData: FormData) {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  const estado = formData.get("estado");
  if (!UUID_PATTERN.test(id) || (estado !== "perdida" && estado !== "activa")) return;

  const supabase = await createClient();
  // RLS: solo el dueño, y solo entre "activa" y "perdida".
  const { error } = await supabase.from("tags").update({ estado }).eq("id", id);
  if (error) console.error("[estado] update", error.code);
  revalidatePath("/mi-espacio");
}

export async function aceptarTerminos(formData: FormData) {
  const user = await requireUser();
  if (formData.get("acepta") !== "on") return;
  const supabase = await createClient();
  await recordAccountConsents(supabase, user.id);
  revalidatePath("/mi-espacio");
}

export async function salir() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
