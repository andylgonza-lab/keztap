"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { authMethods } from "@/config/auth";
import { recordAccountConsents } from "@/lib/consents";
import { getSiteUrl, hasSupabaseEnv } from "@/lib/env";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

export type LoginState = {
  step: "correo" | "codigo";
  email?: string;
  next: string;
  error?: string;
  info?: string;
};

const GENERIC_ERROR = "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.";
const TOO_MANY = "Hiciste varios intentos seguidos. Espera unos minutos y vuelve a intentar.";
const DIEZ_MIN = 10 * 60 * 1000;

const emailSchema = z.email().max(254);
const codeSchema = z.string().regex(/^\d{6,10}$/);

/**
 * Un solo formulario en dos pasos:
 *   1. "pedir":     la persona escribe su correo y acepta los términos.
 *                   Supabase le envía un correo con un código y un enlace.
 *   2. "verificar": escribe el código y entra.
 *   "volver":       vuelve al paso 1 para usar otro correo.
 *   "google":       entra con su cuenta de Google (ver entrarConGoogle).
 */
export async function ingresar(prev: LoginState, formData: FormData): Promise<LoginState> {
  const intent = formData.get("intent");
  const next = safeNext(formData.get("next"));

  if (intent === "volver") return { step: "correo", next };

  if (intent === "google") return entrarConGoogle(prev, formData, next);

  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!emailSchema.safeParse(email).success) {
    return { step: "correo", email, next, error: "Revisa tu correo: parece que falta algo o tiene un error." };
  }

  if (!hasSupabaseEnv()) {
    console.error("[ingresar] Supabase no está configurado (.env.local).");
    return { ...prev, next, error: GENERIC_ERROR };
  }

  const ip = await getClientIp();

  if (intent === "pedir") {
    if (!authMethods.emailCode) return { step: "correo", next, error: GENERIC_ERROR };
    if (formData.get("acepta") !== "on") {
      return { step: "correo", email, next, error: "Para continuar, acepta los términos y la política de privacidad." };
    }
    if (!rateLimit(`otp-ip:${ip}`, 6, DIEZ_MIN) || !rateLimit(`otp-mail:${email}`, 4, DIEZ_MIN)) {
      return { step: prev.step, email, next, error: TOO_MANY };
    }
    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        shouldCreateUser: true,
        emailRedirectTo: `${getSiteUrl()}/auth/confirmar?next=${encodeURIComponent(next)}`,
      },
    });
    if (error) {
      console.error("[ingresar] signInWithOtp", error.status, error.code);
      if (error.status === 429) {
        return {
          step: prev.step,
          email,
          next,
          error: "Ya te enviamos un correo hace poco. Espera un minuto y vuelve a intentar.",
        };
      }
      return { step: "correo", email, next, error: GENERIC_ERROR };
    }
    return {
      step: "codigo",
      email,
      next,
      info: prev.step === "codigo" ? "Listo, te enviamos un correo nuevo." : undefined,
    };
  }

  if (intent === "verificar") {
    const token = String(formData.get("codigo") ?? "").replace(/\s/g, "");
    if (!codeSchema.safeParse(token).success) {
      return { step: "codigo", email, next, error: "El código son solo números. Revísalo y vuelve a intentar." };
    }
    if (!rateLimit(`verify-ip:${ip}`, 12, DIEZ_MIN) || !rateLimit(`verify-mail:${email}`, 8, DIEZ_MIN)) {
      return { step: "codigo", email, next, error: TOO_MANY };
    }
    const supabase = await createClient();
    const { data, error } = await supabase.auth.verifyOtp({ email, token, type: "email" });
    if (error || !data.user) {
      return {
        step: "codigo",
        email,
        next,
        error: "Ese código no es correcto o ya venció. Revísalo y vuelve a intentar.",
      };
    }
    // Aceptó los términos en el paso 1 (sin aceptar no se envía el código).
    await recordAccountConsents(supabase, data.user.id);
    redirect(next);
  }

  return { step: "correo", next };
}

/**
 * Botón "Continuar con Google". Supabase arma el enlace seguro (con PKCE:
 * una clave de un solo uso que queda en una cookie) y mandamos a la persona
 * a Google. Al volver, /auth/confirmar canjea el código por la sesión.
 */
async function entrarConGoogle(prev: LoginState, formData: FormData, next: string): Promise<LoginState> {
  if (!authMethods.google) return { step: "correo", next, error: GENERIC_ERROR };
  if (formData.get("acepta") !== "on") {
    return { step: "correo", next, error: "Para continuar, acepta los términos y la política de privacidad." };
  }
  if (!hasSupabaseEnv()) {
    console.error("[ingresar] Supabase no está configurado (.env.local).");
    return { ...prev, step: "correo", next, error: GENERIC_ERROR };
  }
  const ip = await getClientIp();
  if (!rateLimit(`google-ip:${ip}`, 20, DIEZ_MIN)) return { step: "correo", next, error: TOO_MANY };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${getSiteUrl()}/auth/confirmar?next=${encodeURIComponent(next)}`,
      // Deja elegir la cuenta si la persona tiene varias.
      queryParams: { prompt: "select_account" },
    },
  });
  if (error || !data.url) {
    console.error("[ingresar] google", error?.status, error?.code);
    return { step: "correo", next, error: GENERIC_ERROR };
  }
  redirect(data.url);
}
