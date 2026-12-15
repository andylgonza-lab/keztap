"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { adminErrorMessage, orderEstados, requireAdmin } from "@/lib/admin";
import { normalizePhone } from "@/lib/phone";
import { createClient } from "@/lib/supabase/server";
import { parseSlugInput } from "@/lib/tags";

// ---------------------------------------------------------------------
// Registrar una venta hecha fuera del sitio (WhatsApp, en persona…)
// ---------------------------------------------------------------------
export type VentaField = "nombre" | "telefono" | "email" | "productos" | "envio" | "tarjetas" | "direccion";
export type VentaState = { error?: string; fieldErrors?: Partial<Record<VentaField, string>>; values?: Record<string, string> };

const texto = (max: number, msg: string) => z.string().trim().max(max, msg);

const schema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre de quien compra.").max(120, "Usa un nombre más corto."),
  telefono: texto(30, "Revisa el teléfono."),
  email: z.union([z.literal(""), z.email("Revisa el correo.").max(254)]),
  region: texto(60, "Usa un texto más corto."),
  comuna: texto(60, "Usa un texto más corto."),
  direccion: texto(200, "La dirección es muy larga."),
  notas: texto(500, "Las notas son muy largas."),
  envio: z.coerce.number({ error: "Escribe el costo de envío en pesos." }).int("Usa un número entero.").min(0).max(1_000_000),
  canal: z.enum(["whatsapp", "presencial", "otro"]),
  estado: z.enum(orderEstados),
});

export async function registrarVenta(_prev: VentaState, formData: FormData): Promise<VentaState> {
  await requireAdmin("/admin/ventas/nueva");

  const values: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") values[k] = v.slice(0, 2000);

  const parsed = schema.safeParse(values);
  const fieldErrors: VentaState["fieldErrors"] = {};
  if (!parsed.success) {
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as VentaField;
      fieldErrors[key] ??= issue.message;
    }
  }

  // Teléfono chileno opcional.
  let telefono: string | null = null;
  if (parsed.success && parsed.data.telefono) {
    telefono = normalizePhone(parsed.data.telefono);
    if (!telefono) fieldErrors.telefono = "Escribe un celular chileno, por ejemplo 9 1234 5678.";
  }

  // Productos: campos "cantidad_<product_id>".
  const items = Object.entries(values)
    .filter(([k]) => k.startsWith("cantidad_"))
    .map(([k, v]) => ({ product_id: k.slice("cantidad_".length), cantidad: Number.parseInt(v || "0", 10) }))
    .filter((i) => /^[0-9a-f-]{36}$/i.test(i.product_id) && Number.isFinite(i.cantidad) && i.cantidad > 0);
  if (items.length === 0) fieldErrors.productos = "Indica al menos un producto con su cantidad.";
  if (items.some((i) => i.cantidad > 100)) fieldErrors.productos = "Cada cantidad puede ser de hasta 100.";

  // Tarjetas entregadas: enlaces o slugs, uno por línea (opcional).
  const lineas = (values.tarjetas ?? "").split(/[\s,;]+/).map((l) => l.trim()).filter(Boolean);
  const slugs = [...new Set(lineas.map(parseSlugInput))];
  if (slugs.some((s) => s === null)) fieldErrors.tarjetas = "Hay un enlace que no reconocemos. Pega un enlace por línea.";
  if (slugs.length > 100) fieldErrors.tarjetas = "Puedes asignar hasta 100 tarjetas por venta.";

  if (!parsed.success || Object.keys(fieldErrors).length > 0) return { fieldErrors, values };
  const d = parsed.data;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_registrar_venta", {
    p_cliente: {
      nombre: d.nombre,
      email: d.email.toLowerCase(),
      telefono: telefono ?? "",
      region: d.region,
      comuna: d.comuna,
      direccion: d.direccion,
      notas: d.notas,
    },
    p_items: items,
    p_envio: d.envio,
    p_estado: d.estado,
    p_canal: d.canal,
    p_slugs: slugs as string[],
  });
  if (error) {
    console.error("[admin] registrar venta", error.code, error.message);
    const msg = adminErrorMessage(error.message);
    const campo: VentaField | null = error.message.startsWith("tarjeta_") ? "tarjetas" : error.message === "precio_pendiente" || error.message === "items_invalidos" ? "productos" : null;
    return campo ? { fieldErrors: { [campo]: msg }, values } : { error: msg, values };
  }

  revalidatePath("/admin/ventas");
  revalidatePath("/admin");
  redirect(`/admin/ventas?nueva=${(data as { numero: number }).numero}`);
}

// ---------------------------------------------------------------------
// Cambiar el estado de una venta
// ---------------------------------------------------------------------
export type EstadoVentaState = { error?: string; ok?: string };

export async function cambiarEstadoVenta(_prev: EstadoVentaState, formData: FormData): Promise<EstadoVentaState> {
  await requireAdmin("/admin/ventas");
  const parsed = z
    .object({ id: z.uuid(), estado: z.enum(orderEstados) })
    .safeParse({ id: formData.get("id"), estado: formData.get("estado") });
  if (!parsed.success) return { error: adminErrorMessage(undefined) };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_cambiar_estado_venta", {
    p_order_id: parsed.data.id,
    p_estado: parsed.data.estado,
  });
  if (error || data !== "ok") {
    console.error("[admin] estado venta", error?.code);
    return { error: adminErrorMessage(error?.message) };
  }
  revalidatePath("/admin/ventas");
  revalidatePath("/admin");
  revalidatePath("/admin/tarjetas");
  return { ok: "Listo, ya quedó guardado." };
}
