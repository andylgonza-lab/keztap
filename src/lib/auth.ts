import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = { id: string; email: string | null; name: string | null };

/**
 * Persona con sesión, o null. Verifica la sesión con Supabase (no confía
 * solo en la cookie). Se memoriza por solicitud con React.cache.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  // Nombre que entrega Google (si entró con Google). Solo para saludar.
  const meta = data.user.user_metadata ?? {};
  const rawName = typeof meta.full_name === "string" ? meta.full_name : typeof meta.name === "string" ? meta.name : null;
  const name = rawName ? rawName.trim().slice(0, 80) || null : null;
  return { id: data.user.id, email: data.user.email ?? null, name };
});

/** Igual que getCurrentUser, pero manda a /ingresar si no hay sesión. */
export async function requireUser(next = "/mi-espacio"): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/ingresar?next=${encodeURIComponent(next)}`);
  return user;
}
