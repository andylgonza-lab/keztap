"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { generateActivationCode } from "@/lib/activation-code";
import { adminErrorMessage, requireAdmin } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

export type TagActionState = { error?: string; ok?: string; codigo?: string };

const schema = z.object({
  id: z.uuid(),
  accion: z.enum(["vendido", "inventario", "suspendida", "activa", "codigo", "renovar", "premium", "basico"]),
});

const okMessages: Record<string, string> = {
  vendido: "Listo, quedó como vendida.",
  inventario: "Listo, volvió a bodega.",
  suspendida: "Listo, la tarjeta quedó en pausa. Su página ya no se muestra.",
  activa: "Listo, la tarjeta volvió a funcionar.",
};

/** Acciones sobre una tarjeta del inventario (la base de datos valida cada cambio). */
export async function accionTarjeta(_prev: TagActionState, formData: FormData): Promise<TagActionState> {
  await requireAdmin("/admin/tarjetas");
  const parsed = schema.safeParse({ id: formData.get("id"), accion: formData.get("accion") });
  if (!parsed.success) return { error: adminErrorMessage(undefined) };
  const { id, accion } = parsed.data;
  const supabase = await createClient();

  if (accion === "premium" || accion === "basico") {
    const { data, error } = await supabase.rpc("cambiar_plan_recuerdo", { p_tag_id: id, p_plan: accion });
    if (error) {
      console.error("[admin] plan recuerdo", error.code);
      return { error: adminErrorMessage(error.message) };
    }
    if (data === "no_cabe") {
      return { error: "No se puede volver a Básico: lo guardado pasa de 100 MB o tiene chats con fotos y audios." };
    }
    if (data !== "ok") return { error: "Esta tarjeta no es de Recuerdos." };
    revalidatePath("/admin/tarjetas");
    return { ok: accion === "premium" ? "Listo, quedó en plan Premium (250 MB, chat completo)." : "Listo, quedó en plan Básico (100 MB)." };
  }

  if (accion === "renovar") {
    const { data, error } = await supabase.rpc("renovar_recuerdo", { p_tag_id: id, p_anios: 1 });
    if (error) {
      console.error("[admin] renovar recuerdo", error.code);
      return {
        error: error.code === "P0002" ? "Esta tarjeta todavía no tiene un recuerdo guardado." : adminErrorMessage(error.message),
      };
    }
    revalidatePath("/admin/tarjetas");
    const hasta = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "long" }).format(new Date(String(data)));
    return { ok: `Listo, el recuerdo se muestra hasta el ${hasta}.` };
  }

  if (accion === "codigo") {
    const codigo = generateActivationCode();
    const { data, error } = await supabase.rpc("admin_nuevo_codigo", { p_tag_id: id, p_codigo: codigo });
    if (error) {
      console.error("[admin] nuevo código", error.code);
      return { error: adminErrorMessage(error.message) };
    }
    if (data !== "ok") return { error: "Solo se puede cambiar el código de tarjetas que todavía no tienen dueño." };
    revalidatePath("/admin/tarjetas");
    return { codigo };
  }

  const { data, error } = await supabase.rpc("admin_cambiar_estado_tag", { p_tag_id: id, p_estado: accion });
  if (error) {
    console.error("[admin] cambiar estado", error.code);
    return { error: adminErrorMessage(error.message) };
  }
  if (data !== "ok") return { error: "Ese cambio no se puede hacer en el estado actual de la tarjeta." };
  revalidatePath("/admin/tarjetas");
  revalidatePath("/admin");
  return { ok: okMessages[accion] };
}
