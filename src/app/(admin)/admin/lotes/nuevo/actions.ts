"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { generateActivationCode } from "@/lib/activation-code";
import { adminErrorMessage, requireAdmin } from "@/lib/admin";
import { chipUrl, getChipBaseUrl } from "@/lib/env";
import { generateSlug } from "@/lib/slug";
import { createClient } from "@/lib/supabase/server";

export type LoteItem = { slug: string; nfc: string; qr: string };
export type LoteState = {
  error?: string;
  fieldErrors?: Partial<Record<"tipo" | "cantidad" | "lote", string>>;
  values?: { tipo?: string; cantidad?: string; lote?: string };
  /** Resultado: enlaces para grabar los chips. Sin códigos: el código para dejarla lista nace en la venta. */
  result?: { lote: string; tipo: string; base: string; items: LoteItem[] };
};

const schema = z.object({
  tipo: z.enum(["presentacion", "sos", "mascota", "conductor", "recuerdo"], { error: "Elige qué tipo de tarjeta vas a crear." }),
  cantidad: z.coerce
    .number({ error: "Escribe cuántas quieres crear." })
    .int("Escribe un número entero.")
    .min(1, "Crea al menos 1.")
    .max(100, "Puedes crear hasta 100 por lote. Si necesitas más, crea otro lote."),
  lote: z
    .string()
    .trim()
    .min(1, "Ponle un nombre al lote para encontrarlo después.")
    .max(60, "Usa un nombre más corto (máximo 60 caracteres).")
    .regex(/^[\p{L}\p{N} ._-]+$/u, "Usa solo letras, números, espacios, guiones o puntos."),
});

/**
 * Crea un lote de chips en bodega y devuelve sus enlaces.
 * Cada chip recibe un código al azar que NADIE conoce (no se muestra), así
 * que un chip de bodega no se puede dejar listo. El código que se entrega al
 * cliente se crea al hacer el instructivo de la venta.
 */
export async function crearLote(_prev: LoteState, formData: FormData): Promise<LoteState> {
  await requireAdmin("/admin/lotes/nuevo");

  const values = {
    tipo: String(formData.get("tipo") ?? ""),
    cantidad: String(formData.get("cantidad") ?? ""),
    lote: String(formData.get("lote") ?? "").slice(0, 120),
  };
  const parsed = schema.safeParse(values);
  if (!parsed.success) {
    const fieldErrors: LoteState["fieldErrors"] = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0] as keyof NonNullable<LoteState["fieldErrors"]>;
      fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors, values };
  }
  const { tipo, cantidad, lote } = parsed.data;
  const supabase = await createClient();

  // Un choque de slugs es casi imposible (≈81 bits de azar), pero si pasa
  // se reintenta con slugs nuevos.
  for (let intento = 0; intento < 3; intento++) {
    const slugs = new Set<string>();
    while (slugs.size < cantidad) slugs.add(generateSlug());
    const items = [...slugs].map((slug) => ({ slug, codigo: generateActivationCode() }));

    const { error } = await supabase.rpc("admin_crear_lote", {
      p_tipo: tipo,
      p_lote: lote,
      p_slugs: items.map((i) => i.slug),
      p_codigos: items.map((i) => i.codigo),
    });

    if (!error) {
      revalidatePath("/admin");
      return {
        result: {
          lote,
          tipo,
          base: getChipBaseUrl(),
          items: items.map((i) => ({ slug: i.slug, nfc: chipUrl(i.slug, "nfc"), qr: chipUrl(i.slug, "qr") })),
        },
      };
    }
    if (error.code !== "23505") {
      console.error("[admin] crear lote", error.code, error.message);
      return { error: adminErrorMessage(error.message), values };
    }
  }
  return { error: adminErrorMessage(undefined), values };
}
