"use client";

import { Check, Copy, MessageCircle, Printer } from "lucide-react";
import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";
import { brand } from "@/config/brand";
import { productColors } from "@/config/design-tokens";
import { mensajeWhatsApp, pasoDelProducto, pasosComunes, type Instructivo, type InstructivoTarjeta } from "@/lib/instructivo";
import { formatPhone } from "@/lib/phone";

/**
 * Instructivo listo para entregar: una hoja media carta por tarjeta (para
 * imprimir o "Guardar como PDF") y el mismo contenido como mensaje de
 * WhatsApp. Los códigos solo viven en esta pantalla.
 */
export function InstructivoVista({ inst }: { inst: Instructivo }) {
  const [qrs, setQrs] = useState<Record<string, string>>({});
  const [copiado, setCopiado] = useState(false);
  const mensaje = useMemo(() => mensajeWhatsApp(inst, brand.name), [inst]);
  const pendientes = useMemo(() => inst.tarjetas.filter((t) => t.codigo), [inst]);
  const listas = inst.tarjetas.filter((t) => !t.codigo);

  // QR dibujados en el navegador: nada sale a otro servicio.
  useEffect(() => {
    let cancelado = false;
    Promise.all(
      pendientes.map(async (t) => [t.slug, await QRCode.toString(t.activarUrl, { type: "svg", margin: 1, errorCorrectionLevel: "M" })] as const),
    ).then((pares) => {
      if (!cancelado) setQrs(Object.fromEntries(pares));
    });
    return () => {
      cancelado = true;
    };
  }, [pendientes]);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(mensaje);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      window.prompt("Copia el mensaje:", mensaje);
    }
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 print:hidden">
        {pendientes.length > 0 ? (
          <Notice tone="ok">
            <strong>Listo, el instructivo está creado.</strong> Descárgalo o envíalo ahora: los códigos se muestran solo
            esta vez. Si lo pierdes, crea uno nuevo (el anterior deja de servir).
          </Notice>
        ) : (
          <Notice>Todas las tarjetas de esta venta ya están listas. No hay códigos que entregar.</Notice>
        )}
        {listas.length > 0 && pendientes.length > 0 && (
          <Notice>
            {listas.length === 1 ? "Una tarjeta ya está lista" : `${listas.length} tarjetas ya están listas`}: no llevan código.
          </Notice>
        )}

        {pendientes.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => window.print()} className={buttonClasses("cta", "md")}>
              <Printer className="h-4 w-4" aria-hidden="true" /> Descargar PDF o imprimir
            </button>
            {inst.telefono && (
              <a
                href={`https://wa.me/${inst.telefono}?text=${encodeURIComponent(mensaje)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses("secondary", "md")}
              >
                <MessageCircle className="h-4 w-4" aria-hidden="true" /> Enviar por WhatsApp
              </a>
            )}
            <button type="button" onClick={copiar} className={buttonClasses("secondary", "md")}>
              {copiado ? <Check className="h-4 w-4" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              {copiado ? "Copiado" : "Copiar mensaje"}
            </button>
          </div>
        )}
        {pendientes.length > 0 && (
          <p className="text-sm text-text-muted">
            Para el PDF: en la ventana de impresión elige <strong>«Guardar como PDF»</strong> como destino. Sale una hoja
            media carta por tarjeta.
            {!inst.telefono && " Esta venta no tiene celular: copia el mensaje y pégalo en el chat del cliente."}
          </p>
        )}

        {pendientes.length > 0 && (
          <details className="rounded-2xl border border-border bg-surface p-4 text-sm">
            <summary className="cursor-pointer font-semibold">Ver el mensaje de WhatsApp</summary>
            <pre className="mt-3 font-sans whitespace-pre-wrap text-text-muted">{mensaje}</pre>
          </details>
        )}
      </div>

      {pendientes.length > 0 && (
        <section aria-label="Instructivo para imprimir" className="space-y-6 print:space-y-0">
          {pendientes.map((t) => (
            <Hoja key={t.slug} inst={inst} t={t} svg={qrs[t.slug]} />
          ))}
        </section>
      )}
    </div>
  );
}

function Hoja({ inst, t, svg }: { inst: Instructivo; t: InstructivoTarjeta; svg?: string }) {
  const primerNombre = inst.nombre.trim().split(/\s+/)[0] ?? "";
  const ayuda = brand.whatsapp ? formatPhone(`+${brand.whatsapp}`) : null;
  return (
    <article className="hoja-instructivo mx-auto w-full max-w-[140mm] rounded-2xl border border-border bg-white p-6 text-[#0a0a0a] shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="flex items-center justify-between gap-3 border-b border-[#e5e7eb] pb-3">
        <p className="font-display text-xl font-extrabold tracking-tight">{brand.name.toLowerCase()}</p>
        <p className="flex min-w-0 items-center gap-1.5 text-right text-[11px] leading-tight font-semibold text-[#4b5563]">
          <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: productColors[t.tipo] }} />
          {t.producto}
        </p>
      </header>

      <h2 className="mt-5 font-display text-xl leading-tight font-bold">
        Hola{primerNombre ? `, ${primerNombre}` : ""}. Deja lista tu tarjeta en 2 minutos.
      </h2>

      <div className="mt-4 flex items-center gap-4 rounded-xl border-2 border-[#0a0a0a] p-3">
        {svg ? (
          <div
            className="h-24 w-24 shrink-0"
            role="img"
            aria-label="Código QR para dejar lista la tarjeta"
            // SVG generado localmente por la librería qrcode a partir de nuestra propia URL.
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div className="h-24 w-24 shrink-0 animate-pulse rounded bg-[#eee]" aria-hidden="true" />
        )}
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-[#4b5563] uppercase">Tu código de activación</p>
          <p className="font-mono text-2xl font-bold tracking-widest">{formato(t.codigo!)}</p>
          <p className="mt-1 text-[10px] break-all text-[#4b5563]">Tarjeta: {t.direccion}</p>
        </div>
      </div>

      <ol className="mt-5 space-y-2.5 text-[14px] leading-snug">
        {pasosComunes.map((paso, i) => (
          <Paso key={paso} n={i + 1} texto={paso} />
        ))}
        <Paso n={pasosComunes.length + 1} texto={pasoDelProducto(t.tipo, t.plan)} />
      </ol>

      <div className="mt-5 rounded-xl bg-[#f3f4f6] p-3.5 text-[12.5px] leading-snug text-[#374151]">
        <p>
          <strong>Para cambiar algo después:</strong> entra a {inst.espacio}.
        </p>
        <p className="mt-1">
          <strong>Si pierdes la tarjeta:</strong> márcala como perdida en tu espacio y deja de mostrarse.
        </p>
        {ayuda && (
          <p className="mt-1">
            <strong>¿Dudas?</strong> Escríbenos por WhatsApp al {ayuda}.
          </p>
        )}
      </div>

      <p className="mt-4 text-center text-[10.5px] text-[#6b7280]">
        Venta N° {inst.numero} · El código sirve una sola vez. No lo compartas.
      </p>
    </article>
  );
}

function Paso({ n, texto }: { n: number; texto: string }) {
  return (
    <li className="flex gap-2.5">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0a0a0a] text-xs font-bold text-white">{n}</span>
      <span>{texto}</span>
    </li>
  );
}

function formato(codigo: string): string {
  return codigo.length === 8 ? `${codigo.slice(0, 4)}-${codigo.slice(4)}` : codigo;
}
