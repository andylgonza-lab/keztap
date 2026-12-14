import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { recordAccountConsents } from "@/lib/consents";
import { hasSupabaseEnv } from "@/lib/env";
import { safeNext } from "@/lib/safe-next";
import { createClient } from "@/lib/supabase/server";

const OTP_TYPES: EmailOtpType[] = ["email", "magiclink", "signup", "invite", "recovery", "email_change"];

/**
 * Vuelta del ingreso. Acepta:
 *   ?code=...                    (Google, o el enlace de correo por defecto)
 *   ?token_hash=...&type=email   (plantilla de correo recomendada, ver README)
 *   ?error=...                   (la persona canceló en Google)
 * Si todo sale bien, entra a /mi-espacio; si no, vuelve a /ingresar con aviso.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const tokenHash = searchParams.get("token_hash");
  const fail = NextResponse.redirect(
    new URL(`/ingresar?error=${tokenHash ? "enlace" : "acceso"}&next=${encodeURIComponent(next)}`, request.url),
  );

  if (!hasSupabaseEnv() || searchParams.has("error")) return fail;

  const supabase = await createClient();
  const type = searchParams.get("type") as EmailOtpType | null;
  const code = searchParams.get("code");

  let userId: string | undefined;
  if (tokenHash && type && OTP_TYPES.includes(type) && /^[A-Za-z0-9_-]{10,200}$/.test(tokenHash)) {
    const { data, error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) userId = data.user?.id;
  } else if (code && /^[A-Za-z0-9-]{10,200}$/.test(code)) {
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) userId = data.user?.id;
  }

  if (!userId) return fail;

  // Para pedir el correo o usar Google tuvo que aceptar los términos (ver ingresar/actions.ts).
  await recordAccountConsents(supabase, userId);
  return NextResponse.redirect(new URL(next, request.url));
}
