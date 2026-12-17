"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { generateActivationCode } from "@/lib/activation-code";
import { adminErrorMessage, orderEstados, requireAdmin } from "@/lib/admin";
import type { ProductKind } from "@/config/design-tokens";
import { chipUrl, getSiteUrl } from "@/lib/env";
import type { Instructivo } from "@/lib/instructivo";
import { normalizePhone, phoneDigits } from "@/lib/phone";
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
  redirect(`/admin/ventas/${(data as { id: string }).id}?nueva=1`);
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

// ---------------------------------------------------------------------
// Instructivo de una venta: crea un código NUEVO para cada tarjeta que
// todavía no está lista (los anteriores dejan de servir) y devuelve los
// datos para la hoja (PDF) y el mensaje de WhatsApp. Los códigos solo
// viven en esta respuesta: en la base queda su versión cifrada.
// ---------------------------------------------------------------------
export type VentaDetalle = {
  id: string;
  numero: number;
  created_at: string;
  estado: (typeof orderEstados)[number];
  canal: string;
  nombre: string;
  email: string | null;
  telefono: string | null;
  region: string | null;
  comuna: string | null;
  direccion: string | null;
  notas: string | null;
  subtotal_clp: number;
  envio_clp: number;
  total_clp: number;
  items: {
    id: string;
    producto: string;
    tipo: ProductKind;
    precio_clp: number;
    tag_id: string | null;
    slug: string | null;
    tag_estado: string | null;
    plan: "basico" | "premium" | null;
    lista: boolean | null;
  }[];
};

export type InstructivoState = { error?: string; instructivo?: Instructivo };

export async function crearInstructivo(_prev: InstructivoState, formData: FormData): Promise<InstructivoState> {
  const parsed = z.uuid().safeParse(formData.get("id"));
  await requireAdmin(parsed.success ? `/admin/ventas/${parsed.data}` : "/admin/ventas");
  if (!parsed.success) return { error: adminErrorMessage(undefined) };

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_venta", { p_order_id: parsed.data });
  if (error || !data) {
    console.error("[admin] venta instructivo", error?.code);
    return { error: adminErrorMessage(error?.message) };
  }
  const venta = data as VentaDetalle;
  const conTarjeta = venta.items.filter((i) => i.tag_id && i.slug);
  if (conTarjeta.length === 0) {
    return { error: "Esta venta no tiene tarjetas asignadas. Sin tarjeta no hay código que entregar." };
  }

  const site = getSiteUrl();
  const sinProtocolo = (url: string) => url.replace(/^https?:\/\//, "");
  const tarjetas: Instructivo["tarjetas"] = [];

  for (const item of conTarjeta) {
    let codigo: string | null = null;
    if (!item.lista) {
      codigo = generateActivationCode();
      const res = await supabase.rpc("admin_nuevo_codigo", { p_tag_id: item.tag_id, p_codigo: codigo });
      if (res.error || res.data !== "ok") {
        console.error("[admin] codigo instructivo", res.error?.code, res.data);
        return { error: "No pudimos crear el código de una de las tarjetas. Revisa que siga sin dueño e inténtalo de nuevo." };
      }
    }
    tarjetas.push({
      tipo: item.tipo,
      producto: item.producto,
      slug: item.slug!,
      direccion: sinProtocolo(chipUrl(item.slug!)),
      activarUrl: `${site}/mi-espacio?activar=${encodeURIComponent(item.slug!)}#activar`,
      codigo,
      plan: item.tipo === "recuerdo" ? (item.plan ?? "basico") : null,
    });
  }

  revalidatePath("/admin/tarjetas");
  return {
    instructivo: {
      numero: venta.numero,
      nombre: venta.nombre,
      telefono: venta.telefono ? phoneDigits(venta.telefono) : null,
      espacio: `${sinProtocolo(site)}/mi-espacio`,
      tarjetas,
    },
  };
}
