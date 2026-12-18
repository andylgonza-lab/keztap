"use client";

import { Check, Copy, Download, Printer, RotateCcw } from "lucide-react";
import QRCode from "qrcode";
import { useActionState, useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, Notice } from "@/components/ui/Field";
import { productColors, type ProductKind } from "@/config/design-tokens";
import { tagTipoLabel } from "@/lib/tags";
import { crearLote, type LoteItem, type LoteState } from "./actions";

const tipos: ProductKind[] = ["presentacion", "sos", "mascota", "conductor", "recuerdo"];

export function LoteForm({ today }: { today: string }) {
  const [state, action, pending] = useActionState<LoteState, FormData>(crearLote, {});
  const [tipo, setTipo] = useState<ProductKind>((state.values?.tipo as ProductKind) ?? "presentacion");
  const [dismissed, setDismissed] = useState<LoteState["result"] | null>(null);

  const result = state.result && state.result !== dismissed ? state.result : null;
  if (result) return <LoteResult result={result} onReset={() => setDismissed(state.result ?? null)} />;

  const errors = state.fieldErrors ?? {};
  return (
    <form action={action} className="max-w-2xl space-y-6 rounded-3xl border border-border bg-surface p-5 sm:p-7" noValidate>
      {state.error && <Notice tone="error">{state.error}</Notice>}

      <fieldset>
        <legend className="text-sm font-semibold">¿Qué vas a crear?</legend>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {tipos.map((t) => (
            <label
              key={t}
              className="flex cursor-pointer items-center gap-3 rounded-xl border-[1.5px] border-border px-4 py-3 has-[:checked]:border-text has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-acc"
            >
              <input
                type="radio"
                name="tipo"
                value={t}
                checked={tipo === t}
                onChange={() => setTipo(t)}
                className="sr-only"
              />
              <span aria-hidden="true" className="h-3 w-3 rounded-full" style={{ background: productColors[t] }} />
              <span className="text-sm font-medium">{tagTipoLabel[t]}</span>
            </label>
          ))}
        </div>
        {errors.tipo && <p className="mt-1.5 text-sm font-medium text-danger-text">{errors.tipo}</p>}
      </fieldset>

      <Field
        id="cantidad"
        name="cantidad"
        label="Cantidad"
        hint="Entre 1 y 100 por lote."
        type="number"
        inputMode="numeric"
        min={1}
        max={100}
        defaultValue={state.values?.cantidad ?? "10"}
        error={errors.cantidad}
        required
      />

      <Field
        id="lote"
        name="lote"
        label="Nombre del lote"
        hint="Para encontrarlo después. Por ejemplo, la fecha o el pedido al proveedor."
        defaultValue={state.values?.lote ?? `${today} ${tagTipoLabel[tipo].split(" ")[0]?.toLowerCase()}`}
        key={tipo}
        maxLength={60}
        error={errors.lote}
        required
      />

      <button type="submit" disabled={pending} className={buttonClasses("cta", "lg", "w-full sm:w-auto")}>
        {pending ? "Creando…" : "Crear lote"}
      </button>
    </form>
  );
}

function csvCell(value: string | number) {
  const s = String(value);
  return /[";\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Marca "ya lo grabé", guardada solo en este navegador (no es un dato del negocio). */
const CLAVE_GRABADO = "kz-grabado:";

function leerGrabados(slugs: string[]): Record<string, boolean> {
  const out: Record<string, boolean> = {};
  try {
    for (const s of slugs) if (localStorage.getItem(CLAVE_GRABADO + s) === "1") out[s] = true;
  } catch {
    /* sin almacenamiento: se sigue sin recordar */
  }
  return out;
}

export function LoteResult({ result, onReset }: { result: NonNullable<LoteState["result"]>; onReset: () => void }) {
  const [qrs, setQrs] = useState<{ chip: Record<string, string>; producto: Record<string, string> }>({ chip: {}, producto: {} });
  const [grabados, setGrabados] = useState<Record<string, boolean>>(() => leerGrabados(result.items.map((i) => i.slug)));
  const tipo = result.tipo as ProductKind;
  const insecureBase = !/^https:\/\//.test(result.base) || /localhost|127\.0\.0\.1/.test(result.base);
  const listos = result.items.filter((i) => grabados[i.slug]).length;

  // Códigos QR (se dibujan en el navegador; nada sale a otro servicio).
  // - chip: lleva el enlace para grabar, para pasarlo al celular con la cámara.
  // - producto: lleva el enlace del QR impreso (para la hoja opcional).
  useEffect(() => {
    let cancelled = false;
    const svg = (texto: string) => QRCode.toString(texto, { type: "svg", margin: 1, errorCorrectionLevel: "M" });
    Promise.all(result.items.map(async (i) => [i.slug, await svg(i.nfc), await svg(i.qr)] as const)).then((filas) => {
      if (cancelled) return;
      setQrs({
        chip: Object.fromEntries(filas.map(([s, c]) => [s, c])),
        producto: Object.fromEntries(filas.map(([s, , p]) => [s, p])),
      });
    });
    return () => {
      cancelled = true;
    };
  }, [result]);

  function marcar(slug: string, valor: boolean) {
    setGrabados((g) => ({ ...g, [slug]: valor }));
    try {
      if (valor) localStorage.setItem(CLAVE_GRABADO + slug, "1");
      else localStorage.removeItem(CLAVE_GRABADO + slug);
    } catch {
      /* sin almacenamiento */
    }
  }

  function download() {
    const header = ["N°", "Tipo", "Lote", "Enlace para grabar en el chip", "Enlace del código QR", "Dirección corta"];
    const rows = result.items.map((i, n) => [n + 1, tagTipoLabel[tipo], result.lote, i.nfc, i.qr, i.slug]);
    // BOM + punto y coma: Excel en español lo abre directo, con tildes.
    const csv = "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `keztap-lote-${result.lote.replace(/[^\p{L}\p{N}-]+/gu, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 print:hidden">
        <Notice tone="ok">
          <strong>Listo, se crearon {result.items.length} tarjetas en el lote “{result.lote}”.</strong> Ahora graba cada
          chip. El código para el cliente se crea después, en la venta.
        </Notice>
        {insecureBase && (
          <Notice tone="error">
            Ojo: los enlaces apuntan a <strong>{result.base}</strong>. Sirven solo para pruebas en este computador; no
            los grabes en tarjetas que vas a vender.
          </Notice>
        )}

        <div className="rounded-2xl border border-border bg-surface p-4 text-sm">
          <p className="font-semibold">Cómo grabar cada chip</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-text-muted">
            <li>Con la cámara del celular, escanea el código de la fila y copia el enlace (sin abrirlo).</li>
            <li>
              En <strong className="text-text">NFC Tools</strong>: Escribir → Añadir un registro → URL/URI. Pega el enlace,
              toca “Escribir” y acerca el chip.
            </li>
            <li>Marca “Ya lo grabé” y sigue con el próximo.</li>
          </ol>
          <p className="mt-2 text-text-muted">Nunca uses la opción de bloquear el chip: así se puede volver a grabar si cambia la dirección.</p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold" aria-live="polite">
            {listos === result.items.length ? "¡Todos grabados!" : `${listos} de ${result.items.length} grabados`}
          </p>
          <button type="button" onClick={onReset} className={buttonClasses("ghost", "md")}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Crear otro lote
          </button>
        </div>

        <ol className="space-y-3">
          {result.items.map((item, n) => (
            <ChipPorGrabar
              key={item.slug}
              item={item}
              n={n + 1}
              tipo={tipo}
              svg={qrs.chip[item.slug]}
              grabado={Boolean(grabados[item.slug])}
              onMarcar={(v) => marcar(item.slug, v)}
            />
          ))}
        </ol>

        <details className="rounded-2xl border border-border bg-surface p-4 text-sm">
          <summary className="cursor-pointer font-semibold">Otras opciones</summary>
          <p className="mt-2 text-text-muted">
            Los enlaces también quedan en “Tarjetas”. La hoja con QR es solo si imprimes el código en el producto: ese QR
            lleva su propio enlace para saber si la visita llegó por el chip o por la cámara.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={download} className={buttonClasses("secondary", "md")}>
              <Download className="h-4 w-4" aria-hidden="true" /> Descargar planilla
            </button>
            <button type="button" onClick={() => window.print()} className={buttonClasses("secondary", "md")}>
              <Printer className="h-4 w-4" aria-hidden="true" /> Imprimir QR para el producto
            </button>
          </div>
        </details>
      </div>

      {/* Hoja para imprimir (solo al imprimir): QR del producto, lista para recortar. */}
      <section aria-label="Hoja para imprimir" className="hidden print:block">
        <h2 className="mb-3 text-sm font-semibold">
          {tagTipoLabel[tipo]} · Lote “{result.lote}” · {result.items.length} tarjetas
        </h2>
        <ol className="grid grid-cols-4 gap-2">
          {result.items.map((item, n) => (
            <LoteCell key={item.slug} item={item} n={n + 1} tipo={tipo} svg={qrs.producto[item.slug]} />
          ))}
        </ol>
      </section>
    </div>
  );
}

function ChipPorGrabar({
  item,
  n,
  tipo,
  svg,
  grabado,
  onMarcar,
}: {
  item: LoteItem;
  n: number;
  tipo: ProductKind;
  svg?: string;
  grabado: boolean;
  onMarcar: (v: boolean) => void;
}) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(item.nfc);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      window.prompt("Copia este enlace:", item.nfc);
    }
  }

  return (
    <li
      className={`flex flex-wrap items-center gap-4 rounded-2xl border p-3 transition-colors sm:flex-nowrap sm:p-4 ${
        grabado ? "border-acc/40 bg-surface/50" : "border-border bg-surface"
      }`}
    >
      <div className="w-28 shrink-0 rounded-xl bg-white p-1.5 sm:w-32">
        {svg ? (
          <div
            className="aspect-square w-full"
            role="img"
            aria-label={`Código para pasar al celular el enlace del chip ${n}`}
            // SVG generado localmente por la librería qrcode a partir de nuestra propia URL.
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className="aspect-square w-full animate-pulse rounded bg-[#eee]" aria-hidden="true" />
        )}
      </div>

      <div className="min-w-0 flex-1 space-y-2">
        <p className="flex items-center gap-2 font-semibold">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: productColors[tipo] }} />
          Chip N° {n}
          {grabado && (
            <span className="inline-flex items-center gap-1 text-sm font-medium text-text-muted">
              · <Check className="h-4 w-4 text-acc" aria-hidden="true" /> grabado
            </span>
          )}
        </p>
        <p className="font-mono text-xs break-all text-text-muted">{item.nfc}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <button type="button" onClick={copiar} className={buttonClasses("secondary", "md", "h-9 px-3 text-xs")}>
            {copiado ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
            {copiado ? "Copiado" : "Copiar enlace"}
          </button>
          <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              checked={grabado}
              onChange={(e) => onMarcar(e.target.checked)}
              className="h-5 w-5 accent-[var(--acc)]"
            />
            Ya lo grabé
          </label>
        </div>
      </div>
    </li>
  );
}

function LoteCell({ item, n, tipo, svg }: { item: LoteItem; n: number; tipo: ProductKind; svg?: string }) {
  return (
    <li className="break-inside-avoid rounded-lg border border-[#999] bg-white p-3 text-[#0a0a0a]">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold">N° {n}</span>
        <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: productColors[tipo] }} />
      </div>
      {svg ? (
        <div
          className="mx-auto mt-2 aspect-square w-full max-w-40"
          role="img"
          aria-label={`Código QR de la tarjeta ${n}`}
          // SVG generado localmente por la librería qrcode a partir de nuestra propia URL.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div className="mx-auto mt-2 aspect-square w-full max-w-40 rounded bg-[#eee]" aria-hidden="true" />
      )}
      <p className="mt-2 truncate text-center font-mono text-[11px] text-[#4b5563]" title={item.qr}>
        {item.slug}
      </p>
    </li>
  );
}
