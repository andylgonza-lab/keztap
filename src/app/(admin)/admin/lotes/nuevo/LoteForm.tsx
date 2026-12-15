"use client";

import { Download, Printer, RotateCcw } from "lucide-react";
import QRCode from "qrcode";
import { useActionState, useEffect, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, Notice } from "@/components/ui/Field";
import { productColors, type ProductKind } from "@/config/design-tokens";
import { formatActivationCode } from "@/lib/activation-code";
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

function LoteResult({ result, onReset }: { result: NonNullable<LoteState["result"]>; onReset: () => void }) {
  const [downloaded, setDownloaded] = useState(false);
  const [qrs, setQrs] = useState<Record<string, string>>({});
  const tipo = result.tipo as ProductKind;
  const insecureBase = !/^https:\/\//.test(result.base) || /localhost|127\.0\.0\.1/.test(result.base);

  // Códigos QR (se dibujan en el navegador; nada sale a otro servicio).
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      result.items.map(async (i) => [i.slug, await QRCode.toString(i.qr, { type: "svg", margin: 1, errorCorrectionLevel: "M" })] as const),
    ).then((pairs) => {
      if (!cancelled) setQrs(Object.fromEntries(pairs));
    });
    return () => {
      cancelled = true;
    };
  }, [result]);

  // Aviso si se intenta cerrar la página sin haber descargado la planilla.
  useEffect(() => {
    if (downloaded) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [downloaded]);

  function download() {
    const header = ["N°", "Tipo", "Lote", "Enlace para grabar en el chip", "Enlace del código QR", "Código del empaque"];
    const rows = result.items.map((i, n) => [n + 1, tagTipoLabel[tipo], result.lote, i.nfc, i.qr, formatActivationCode(i.codigo)]);
    // BOM + punto y coma: Excel en español lo abre directo, con tildes.
    const csv = "﻿" + [header, ...rows].map((r) => r.map(csvCell).join(";")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `keztap-lote-${result.lote.replace(/[^\p{L}\p{N}-]+/gu, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setDownloaded(true);
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 print:hidden">
        <Notice tone="ok">
          <strong>Listo, se crearon {result.items.length} tarjetas en el lote “{result.lote}”.</strong>
        </Notice>
        <Notice tone="error">
          <strong>Guarda la planilla ahora.</strong> Los códigos del empaque se muestran solo esta vez: por seguridad
          guardamos una versión cifrada que nadie puede leer. Si alguno se pierde, puedes generar uno nuevo desde
          “Tarjetas”.
        </Notice>
        {insecureBase && (
          <Notice tone="error">
            Ojo: los enlaces apuntan a <strong>{result.base}</strong>. Sirven solo para pruebas en este computador; no
            los grabes en tarjetas que vas a vender.
          </Notice>
        )}

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={download} className={buttonClasses("cta", "md")}>
            <Download className="h-4 w-4" aria-hidden="true" /> Descargar planilla
          </button>
          <button type="button" onClick={() => window.print()} className={buttonClasses("secondary", "md")}>
            <Printer className="h-4 w-4" aria-hidden="true" /> Imprimir hoja con QR
          </button>
          <button
            type="button"
            onClick={() => {
              if (downloaded || window.confirm("¿Seguro? Si no descargaste la planilla, perderás los códigos de este lote.")) onReset();
            }}
            className={buttonClasses("ghost", "md")}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" /> Crear otro lote
          </button>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-4 text-sm text-text-muted">
          <p>
            <strong className="text-text">Cómo grabarlas:</strong> con una app como NFC Tools, elige “Escribir → URL” y
            pega el “Enlace para grabar en el chip” de cada fila. El código QR lleva su propio enlace para que sepas si
            la visita llegó por el chip o por la cámara.
          </p>
          <p className="mt-2">El código del empaque va impreso junto a la tarjeta. Sin él, nadie puede dejarla lista a su nombre.</p>
        </div>
      </div>

      {/* Hoja para imprimir: QR + código, lista para recortar. */}
      <section aria-label="Hoja para imprimir" className="hoja-imprimir">
        <h2 className="mb-3 hidden text-sm font-semibold print:block">
          {tagTipoLabel[tipo]} · Lote “{result.lote}” · {result.items.length} tarjetas
        </h2>
        <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-4 print:gap-2">
          {result.items.map((item, n) => (
            <LoteCell key={item.slug} item={item} n={n + 1} tipo={tipo} svg={qrs[item.slug]} />
          ))}
        </ol>
      </section>
    </div>
  );
}

function LoteCell({ item, n, tipo, svg }: { item: LoteItem; n: number; tipo: ProductKind; svg?: string }) {
  return (
    <li className="break-inside-avoid rounded-2xl border border-border bg-white p-3 text-[#0a0a0a] print:rounded-lg print:border-[#999]">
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
        <div className="mx-auto mt-2 aspect-square w-full max-w-40 animate-pulse rounded bg-[#eee]" aria-hidden="true" />
      )}
      <p className="mt-2 text-center text-[11px] text-[#4b5563]">Código para dejarla lista</p>
      <p className="text-center font-mono text-base font-bold tracking-wider">{formatActivationCode(item.codigo)}</p>
      <p className="mt-1 truncate text-center font-mono text-[10px] text-[#4b5563]" title={item.nfc}>
        {item.slug}
      </p>
    </li>
  );
}

