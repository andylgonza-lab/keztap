"use client";

import { strFromU8, unzipSync, type UnzipFileInfo, type Unzipped } from "fflate";
import { MessageCircle, RotateCcw, Upload } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, Notice } from "@/components/ui/Field";
import { achicarFoto } from "@/lib/achicar-foto";
import {
  adjuntosDelChat,
  ARCHIVO_MAX_BYTES,
  CHAT_MAX_BYTES,
  detectarAudio,
  detectarImagen,
  EXT,
  formatearBytes,
  leerChatWhatsApp,
  planInfo,
  tipoAdjunto,
  type Chat,
  type PlanRecuerdo,
} from "@/lib/recuerdos";
import { createClient } from "@/lib/supabase/client";
import { registrarAdjuntos, registrarElemento, type Resultado } from "./actions";

type Props = { tagId: string; userId: string; memoryId: string; usado: number; plan: PlanRecuerdo };

/** Un archivo del .zip que el chat menciona. */
type Entrada = { ruta: string; nombre: string; tamano: number; cat: "foto" | "sticker" | "audio" };

type Plan = {
  texto: string;
  txtBytes: number;
  chat: Chat;
  zip: Uint8Array | null;
  sugerido: string;
  entradas: Entrada[];
  videos: number;
  otros: number;
  faltan: number;
};

/** Un .zip de WhatsApp con archivos puede ser grande, pero hay que leerlo entero en el celular. */
const ZIP_MAX_BYTES = 600 * 1024 * 1024;
const TANDA = 6;

const base = (ruta: string) => ruta.split("/").pop() ?? ruta;

/**
 * Saca del .zip solo los archivos que pasan el filtro. Se usa la versión
 * simple (sin procesos en segundo plano), que funciona igual en todos los
 * celulares; se deja respirar a la pantalla antes de cada tanda.
 */
function descomprimir(datos: Uint8Array, filtro: (f: UnzipFileInfo) => boolean) {
  return new Promise<Unzipped>((ok, mal) =>
    setTimeout(() => {
      try {
        ok(unzipSync(datos, { filter: filtro }));
      } catch (e) {
        mal(e);
      }
    }, 0),
  );
}

type Motivo = "lectura" | "formato" | "subida" | "revision";
const motivoTexto: Record<Motivo, string> = {
  lectura: "no se pudieron sacar del .zip",
  formato: "no son fotos o audios que podamos usar",
  subida: "no se pudieron subir (revisa tu conexión)",
  revision: "no pasaron la revisión al guardarlos",
};

/** "WhatsApp Chat with Abuela.zip" → "Abuela". */
function nombreSugerido(archivo: string) {
  return archivo
    .replace(/\.(zip|txt)$/i, "")
    .replace(/^(WhatsApp Chat with|WhatsApp Chat -|Chat de WhatsApp con|Conversa do WhatsApp com)\s*/i, "")
    .replace(/^_chat$/i, "")
    .trim()
    .slice(0, 120);
}

/**
 * Subir un chat de WhatsApp: el .txt solo ("Sin archivos") o el .zip con
 * fotos, stickers y audios ("Incluir archivos"). Todo se lee en el celular de
 * la persona; solo se suben los archivos que el chat menciona. Los videos no.
 */
export function ImportarChat({ tagId, userId, memoryId, usado, plan: planRecuerdo }: Props) {
  const uid = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [titulo, setTitulo] = useState("");
  const [incluir, setIncluir] = useState({ foto: true, sticker: true, audio: true });
  const [progreso, setProgreso] = useState<string | null>(null);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  /** Detalle técnico corto del primer problema, para soporte. */
  const [detalle, setDetalle] = useState<string | null>(null);
  /** Archivos que fallaron, para reintentarlos en el mismo chat. */
  const [reintento, setReintento] = useState<{ chatId: string; entradas: Entrada[]; total: number; previos: number } | null>(null);
  const libre = Math.max(0, planInfo[planRecuerdo].espacio - usado);
  /** Plan Básico: solo el texto del chat. */
  const completo = planInfo[planRecuerdo].chatCompleto;

  // Aviso si se intenta cerrar la página a mitad de la subida.
  useEffect(() => {
    if (!progreso) return;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", avisar);
    return () => window.removeEventListener("beforeunload", avisar);
  }, [progreso]);

  function reiniciar() {
    setPlan(null);
    setReintento(null);
    setTitulo("");
    setIncluir({ foto: true, sticker: true, audio: true });
    if (fileRef.current) fileRef.current.value = "";
  }

  async function leer(archivo: File) {
    setResultado(null);
    setDetalle(null);
    setReintento(null);
    setPlan(null);
    setLeyendo(true);
    try {
      // Se mira el comienzo del archivo ("PK"): Drive puede entregarlo sin tipo o sin ".zip" en el nombre.
      let inicio: Uint8Array;
      try {
        inicio = new Uint8Array(await archivo.slice(0, 2).arrayBuffer());
      } catch {
        throw new Error("no-abre");
      }
      const esZip = inicio[0] === 0x50 && inicio[1] === 0x4b;
      if (!esZip) {
        const texto = await archivo.text();
        const chat = archivo.size <= CHAT_MAX_BYTES ? leerChatWhatsApp(texto) : null;
        if (!chat) throw new Error(archivo.size > CHAT_MAX_BYTES ? "grande" : "no-chat");
        setPlan({ texto, txtBytes: archivo.size, chat, zip: null, sugerido: nombreSugerido(archivo.name), entradas: [], videos: 0, otros: 0, faltan: 0 });
        setTitulo(nombreSugerido(archivo.name));
        return;
      }
      if (archivo.size > ZIP_MAX_BYTES) throw new Error("zip-grande");

      const zip = new Uint8Array(await archivo.arrayBuffer());
      const lista: { ruta: string; tamano: number }[] = [];
      const txts = await descomprimir(zip, (f) => {
        if (f.name.includes("__MACOSX/") || f.name.endsWith("/")) return false;
        lista.push({ ruta: f.name, tamano: f.originalSize });
        return /\.txt$/i.test(f.name) && f.originalSize <= CHAT_MAX_BYTES;
      });

      // El chat es el .txt que se lee como conversación (en iPhone se llama _chat.txt).
      let elegido: { texto: string; bytes: number; chat: Chat } | null = null;
      for (const [ruta, datos] of Object.entries(txts)) {
        const texto = strFromU8(datos);
        const chat = leerChatWhatsApp(texto);
        if (chat && (!elegido || /_chat\.txt$/i.test(ruta))) elegido = { texto, bytes: datos.length, chat };
      }
      if (!elegido) throw new Error("no-chat");

      const porNombre = new Map(lista.map((e) => [base(e.ruta), e]));
      const entradas: Entrada[] = [];
      let videos = 0;
      let otros = 0;
      let faltan = 0;
      for (const nombre of adjuntosDelChat(elegido.chat)) {
        const cat = tipoAdjunto(nombre);
        const e = porNombre.get(nombre);
        if (cat === "video") videos++;
        else if (cat === "otro") otros++;
        else if (!e) faltan++;
        else if (e.tamano <= ARCHIVO_MAX_BYTES) entradas.push({ ruta: e.ruta, nombre, tamano: e.tamano, cat });
        else otros++;
      }
      setPlan({
        texto: elegido.texto,
        txtBytes: elegido.bytes,
        chat: elegido.chat,
        zip,
        sugerido: nombreSugerido(archivo.name),
        entradas,
        videos,
        otros,
        faltan,
      });
      setTitulo(nombreSugerido(archivo.name));
    } catch (e) {
      const motivo = e instanceof Error ? e.message : "";
      setResultado({
        ok: false,
        message:
          motivo === "grande"
            ? "Ese chat es muy largo (más de 5 MB de texto). Exporta uno más corto."
            : motivo === "zip-grande"
              ? "Ese archivo pesa más de 600 MB. Exporta el chat de nuevo o elige uno más corto."
              : motivo === "no-abre"
                ? "No pudimos abrir ese archivo. Si está en Drive, descárgalo primero a tu celular y elígelo desde Descargas."
                : "Ese archivo no parece un chat exportado de WhatsApp. Sigue los pasos de arriba.",
      });
      if (fileRef.current) fileRef.current.value = "";
    } finally {
      setLeyendo(false);
    }
  }

  /** Sube los archivos del chat en tandas, en el orden del chat, hasta llenar el espacio. */
  async function subirArchivos(chatId: string, entradas: Entrada[], espacio: number) {
    const storage = createClient().storage.from("memories");
    const primerosBytes = async (f: Blob) => new Uint8Array(await f.slice(0, 32).arrayBuffer());
    let restante = espacio;
    let lleno = false;
    let detalle: string | null = null;
    const guardados: Entrada[] = [];
    const fallidas: Entrada[] = [];
    const motivos: Record<Motivo, number> = { lectura: 0, formato: 0, subida: 0, revision: 0 };
    const falla = (e: Entrada, m: Motivo) => {
      fallidas.push(e);
      motivos[m]++;
    };

    for (let n = 0; n < entradas.length && !lleno; n += TANDA) {
      const tanda = entradas.slice(n, n + TANDA);
      setProgreso(`Subiendo archivos: ${Math.min(n + TANDA, entradas.length)} de ${entradas.length}…`);
      const rutas = new Set(tanda.map((e) => e.ruta));
      let datos: Unzipped;
      try {
        datos = await descomprimir(plan!.zip!, (f) => rutas.has(f.name));
      } catch (err) {
        detalle ??= `zip: ${err instanceof Error ? err.message : "?"}`;
        tanda.forEach((e) => falla(e, "lectura"));
        continue;
      }

      // Preparar (achicar fotos, revisar tipo) y decidir qué cabe.
      const listos: { entrada: Entrada; path: string; tipo: "imagen" | "audio"; archivo: Blob; mime: keyof typeof EXT }[] = [];
      for (const e of tanda) {
        const bytes = datos[e.ruta];
        if (!bytes) {
          falla(e, "lectura");
          continue;
        }
        let archivo: Blob = new File([bytes], e.nombre);
        if (e.cat === "foto") archivo = await achicarFoto(archivo as File, 1600, "webp");
        const inicio = await primerosBytes(archivo);
        const tipo = e.cat === "audio" ? "audio" : "imagen";
        const mime = tipo === "audio" ? detectarAudio(inicio) : detectarImagen(inicio);
        if (!mime || archivo.size > ARCHIVO_MAX_BYTES) {
          falla(e, "formato");
          continue;
        }
        if (archivo.size > restante) {
          lleno = true;
          break;
        }
        restante -= archivo.size;
        // Los archivos sacados del .zip no traen tipo: sin él, Supabase los rechaza
        // como "application/octet-stream". Se marca con el tipo real ya revisado.
        if (archivo.type !== mime) archivo = new Blob([archivo], { type: mime });
        listos.push({
          entrada: e,
          path: `${userId}/${memoryId}/chat-${chatId}/${tipo}-${crypto.randomUUID()}.${EXT[mime]}`,
          tipo,
          archivo,
          mime,
        });
      }

      const subidos = await Promise.all(
        listos.map(async (l) => {
          const { error } = await storage.upload(l.path, l.archivo, { contentType: l.mime, upsert: false, cacheControl: "3600" });
          if (!error) return l;
          detalle ??= `subida: ${error.message}`;
          falla(l.entrada, "subida");
          restante += l.archivo.size;
          return null;
        }),
      );
      const ok = subidos.filter((l): l is NonNullable<typeof l> => l !== null);
      if (ok.length === 0) continue;
      const r = await registrarAdjuntos({
        tagId,
        chatId,
        archivos: ok.map((l) => ({ path: l.path, nombre: l.entrada.nombre, tipo: l.tipo })),
      });
      const listosNombres = new Set(r.guardadosNombres);
      for (const l of ok) {
        if (listosNombres.has(l.entrada.nombre)) guardados.push(l.entrada);
        else if (!r.sinEspacio) falla(l.entrada, "revision");
      }
      if (r.error) {
        detalle ??= `servidor: ${r.error}`;
        break;
      }
      if (r.sinEspacio) lleno = true;
    }
    return { guardados, fallidas, motivos, lleno, detalle };
  }

  function informar(res: Awaited<ReturnType<typeof subirArchivos>>, total: number, previos: number) {
    const todos = previos + res.guardados.length;
    const quedan = total - previos - res.guardados.length - res.fallidas.length;
    const partes = Object.entries(res.motivos)
      .filter(([, n]) => n > 0)
      .map(([m, n]) => `${n} ${motivoTexto[m as Motivo]}`);
    const base = `El chat quedó guardado con ${todos} de ${total} ${total === 1 ? "archivo" : "archivos"}`;
    if (res.fallidas.length === 0 && !res.lleno) {
      setResultado({ ok: true, message: total === 0 ? "Listo, el chat quedó guardado." : `Listo. ${base}.` });
      setDetalle(null);
      reiniciar();
      return;
    }
    const textos = [
      `${base}.`,
      partes.length > 0 && `Faltaron ${res.fallidas.length}: ${partes.join("; ")}.`,
      res.lleno && `${Math.max(quedan, 0)} no cupieron: se llenó el espacio del recuerdo y se muestran como "no incluido".`,
      res.fallidas.length > 0 && "Puedes reintentar los que faltaron.",
    ].filter(Boolean);
    setResultado({ ok: false, message: textos.join(" ") });
    setDetalle(res.detalle);
  }

  async function guardar() {
    if (!plan) return;
    setResultado(null);
    setDetalle(null);

    // 1. El chat (texto).
    if (plan.txtBytes > libre) {
      setResultado({ ok: false, message: `No alcanza el espacio: quedan ${formatearBytes(libre)}.` });
      return;
    }
    setProgreso("Guardando la conversación…");
    const storage = createClient().storage.from("memories");
    const txtPath = `${userId}/${memoryId}/chat-${crypto.randomUUID()}.txt`;
    const { error: errTxt } = await storage.upload(txtPath, new Blob([plan.texto], { type: "text/plain" }), {
      contentType: "text/plain",
      upsert: false,
    });
    const chat: Resultado = errTxt
      ? { ok: false, message: "No pudimos subir el chat. Revisa tu conexión y vuelve a intentar." }
      : await registrarElemento({ tagId, tipo: "chat", path: txtPath, titulo: titulo || null });
    if (!chat.ok || !chat.id) {
      setProgreso(null);
      setResultado(chat);
      return;
    }

    // 2. Sus archivos.
    const elegidos = completo ? plan.entradas.filter((e) => incluir[e.cat]) : [];
    const res = await subirArchivos(chat.id, elegidos, libre - plan.txtBytes);
    setProgreso(null);
    setReintento(res.fallidas.length > 0 ? { chatId: chat.id, entradas: res.fallidas, total: elegidos.length, previos: res.guardados.length } : null);
    informar(res, elegidos.length, 0);
  }

  /** Vuelve a intentar solo los archivos que fallaron, en el mismo chat. */
  async function reintentar() {
    if (!plan || !reintento) return;
    setResultado(null);
    setDetalle(null);
    const res = await subirArchivos(reintento.chatId, reintento.entradas, libre);
    setProgreso(null);
    const previos = reintento.previos;
    setReintento(
      res.fallidas.length > 0
        ? { ...reintento, entradas: res.fallidas, previos: previos + res.guardados.length }
        : null,
    );
    informar(res, reintento.total, previos);
  }

  const cuenta = (cat: Entrada["cat"]) => {
    const lista = plan?.entradas.filter((e) => e.cat === cat) ?? [];
    return { n: lista.length, bytes: lista.reduce((s, e) => s + e.tamano, 0) };
  };
  // Las fotos quedan en cerca de un tercio de lo que pesan al achicarlas.
  const estimado = plan
    ? plan.txtBytes +
      (["foto", "sticker", "audio"] as const).reduce(
        (s, cat) => s + (completo && incluir[cat] ? cuenta(cat).bytes * (cat === "foto" ? 0.35 : 1) : 0),
        0,
      )
    : 0;
  const ocupado = leyendo || progreso !== null;

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-4 text-sm">
        <p className="font-semibold">Cómo sacar el chat de WhatsApp</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-text-muted">
          <li>Abre el chat en WhatsApp, toca el nombre arriba y luego “Exportar chat”.</li>
          <li>
            Elige “Incluir archivos” para guardar también fotos, stickers y audios. Si solo quieres el texto, elige “Sin
            archivos”.
          </li>
          <li>Guarda el archivo en tu celular (en iPhone: “Guardar en Archivos”) y súbelo aquí. Es un .zip, o un .txt.</li>
        </ol>
        <p className="mt-2 text-text-muted">
          {completo
            ? "Los videos no se guardan."
            : "Con tu plan Básico se guarda el texto del chat; con el Premium, también fotos, stickers y notas de voz."}{" "}
          Sube solo conversaciones que quieras y puedas compartir: también hablan otras personas.
        </p>
      </div>

      {!plan ? (
        <div>
          <label htmlFor={`${uid}-zip`} className="block text-sm font-semibold">
            Archivo del chat
          </label>
          <input
            ref={fileRef}
            id={`${uid}-zip`}
            type="file"
            // Sin "accept": Android deja en gris los .zip de Drive que vienen con otro tipo. El contenido se revisa al leerlo.
            disabled={ocupado}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void leer(f);
            }}
            className="mt-2 block w-full text-sm text-text-muted file:mr-3 file:rounded-full file:border-0 file:bg-surface-2 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-text"
          />
          {leyendo && <p className="mt-2 text-sm text-text-muted">Leyendo el chat…</p>}
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border border-border p-4">
          <p className="flex items-start gap-2 text-sm">
            <MessageCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Encontramos un chat con <strong>{plan.chat.mensajes.length.toLocaleString("es-CL")} mensajes</strong>
              {plan.chat.participantes.length > 0 && <> entre {plan.chat.participantes.slice(0, 3).join(", ")}</>}
              {plan.chat.participantes.length > 3 && <> y {plan.chat.participantes.length - 3} más</>}.
            </span>
          </p>

          {plan.entradas.length > 0 && !completo && (
            <Notice tone="info">
              El chat trae {plan.entradas.length.toLocaleString("es-CL")} fotos, stickers y audios. Con tu plan Básico se
              guarda el texto de la conversación; los archivos se muestran como “no incluido”. El plan Premium (250 MB)
              guarda el chat completo: escríbenos si quieres cambiarte.
            </Notice>
          )}

          {plan.entradas.length > 0 && completo && (
            <fieldset>
              <legend className="text-sm font-semibold">¿Qué quieres guardar con el chat?</legend>
              <div className="mt-2 space-y-2">
                {(
                  [
                    ["foto", "Fotos", "las achicamos al subir"],
                    ["sticker", "Stickers", null],
                    ["audio", "Audios y notas de voz", null],
                  ] as const
                ).map(([cat, label, nota]) => {
                  const { n, bytes } = cuenta(cat);
                  if (n === 0) return null;
                  return (
                    <label key={cat} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-border px-3 py-2">
                      <input
                        type="checkbox"
                        checked={incluir[cat]}
                        disabled={ocupado}
                        onChange={(e) => setIncluir((v) => ({ ...v, [cat]: e.target.checked }))}
                        className="h-5 w-5 accent-[var(--acc)]"
                      />
                      <span className="text-sm">
                        <strong>{label}</strong>: {n.toLocaleString("es-CL")} ({formatearBytes(bytes)}
                        {nota ? `, ${nota}` : ""})
                      </span>
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}

          {(plan.videos > 0 || plan.otros > 0 || plan.faltan > 0) && (
            <p className="text-sm text-text-muted">
              {[
                plan.videos > 0 && `${plan.videos} ${plan.videos === 1 ? "video" : "videos"}`,
                plan.otros > 0 && `${plan.otros} ${plan.otros === 1 ? "documento u otro archivo" : "documentos u otros archivos"}`,
              ]
                .filter(Boolean)
                .join(" y ")}
              {plan.videos > 0 || plan.otros > 0 ? " no se guardan. " : ""}
              {plan.faltan > 0 &&
                `${plan.faltan} ${plan.faltan === 1 ? "archivo que menciona el chat no venía" : "archivos que menciona el chat no venían"} en el .zip.`}
            </p>
          )}

          <p className="text-sm text-text-muted">
            Espacio libre en este recuerdo: <strong className="text-text">{formatearBytes(libre)}</strong>.
            {plan.zip && <> Esto ocuparía cerca de {formatearBytes(estimado)}.</>}
          </p>
          {estimado > libre && (
            <Notice tone="info">
              Puede que no quepa todo. Guardamos en orden, desde el comienzo del chat, hasta llenar el espacio. Lo que no
              quepa se muestra como “no incluido”.
            </Notice>
          )}

          <Field
            id={`${uid}-titulo`}
            label="Nombre (opcional)"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={120}
            placeholder="Chat con la abuela"
            disabled={ocupado}
          />

          <div className="flex flex-wrap gap-2">
            {reintento ? (
              <button type="button" onClick={reintentar} disabled={ocupado} className={buttonClasses("cta", "md")}>
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                {progreso ?? `Reintentar los que faltaron (${reintento.entradas.length})`}
              </button>
            ) : (
              <button type="button" onClick={guardar} disabled={ocupado} className={buttonClasses("cta", "md")}>
                <Upload className="h-4 w-4" aria-hidden="true" />
                {progreso ?? "Guardar el chat"}
              </button>
            )}
            <button type="button" onClick={reiniciar} disabled={ocupado} className={buttonClasses("secondary", "md")}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" /> Elegir otro archivo
            </button>
          </div>
          {progreso && <p className="text-sm text-text-muted">No cierres esta página hasta que termine.</p>}
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {progreso ?? ""}
      </p>
      {resultado && resultado.message && <Notice tone={resultado.ok ? "ok" : "error"}>{resultado.message}</Notice>}
      {detalle && <p className="text-xs break-words text-text-muted">Detalle para soporte: {detalle.slice(0, 160)}</p>}
    </div>
  );
}
