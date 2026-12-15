"use client";

import { FileText, ImagePlus, MessageCircle, Mic, Upload } from "lucide-react";
import { useId, useRef, useState, useTransition } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, inputClasses, Notice } from "@/components/ui/Field";
import { achicarFoto } from "@/lib/achicar-foto";
import {
  ARCHIVO_MAX_BYTES,
  CHAT_MAX_BYTES,
  detectarAudio,
  detectarImagen,
  ESPACIO_BYTES,
  EXT,
  formatearBytes,
  leerChatWhatsApp,
  TEXTO_MAX,
} from "@/lib/recuerdos";
import { createClient } from "@/lib/supabase/client";
import { agregarTexto, registrarElemento, type Resultado } from "./actions";

type Props = { tagId: string; userId: string; memoryId: string; usado: number };
type Pestana = "fotos" | "audio" | "chat" | "texto";

const pestanas: { key: Pestana; label: string; Icon: typeof ImagePlus }[] = [
  { key: "fotos", label: "Fotos", Icon: ImagePlus },
  { key: "audio", label: "Audio", Icon: Mic },
  { key: "chat", label: "Chat de WhatsApp", Icon: MessageCircle },
  { key: "texto", label: "Texto", Icon: FileText },
];

/** Agregar fotos, audios, chats o textos. Los archivos van directo a la carpeta privada del recuerdo. */
export function Agregar({ tagId, userId, memoryId, usado }: Props) {
  const uid = useId();
  const [pestana, setPestana] = useState<Pestana>("fotos");
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [progreso, setProgreso] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  const [titulo, setTitulo] = useState("");
  const [texto, setTexto] = useState("");
  const ocupado = pending || progreso !== null;
  const libre = ESPACIO_BYTES - usado;

  async function subir(tipo: "imagen" | "audio" | "chat", archivo: File, mime: keyof typeof EXT, tituloEl: string | null) {
    const path = `${userId}/${memoryId}/${tipo}-${crypto.randomUUID()}.${EXT[mime]}`;
    const { error } = await createClient()
      .storage.from("memories")
      .upload(path, archivo, { contentType: mime, upsert: false, cacheControl: "3600" });
    if (error) return { ok: false, message: "No pudimos subir el archivo. Revisa tu conexión y vuelve a intentar." };
    return registrarElemento({ tagId, tipo, path, titulo: tituloEl });
  }

  const primerosBytes = async (f: File) => new Uint8Array(await f.slice(0, 32).arrayBuffer());

  function limpiarCampos() {
    setTitulo("");
    setTexto("");
    if (fileRef.current) fileRef.current.value = "";
  }

  async function enviar(ev: React.FormEvent) {
    ev.preventDefault();
    setResultado(null);
    const archivos = Array.from(fileRef.current?.files ?? []);

    if (pestana === "texto") {
      startTransition(async () => {
        const r = await agregarTexto({ tagId, titulo, texto });
        setResultado(r);
        if (r.ok) limpiarCampos();
      });
      return;
    }
    if (archivos.length === 0) {
      setResultado({ ok: false, message: pestana === "fotos" ? "Elige una o más fotos." : "Elige el archivo." });
      return;
    }

    if (pestana === "fotos") {
      let ok = 0;
      let espacio = libre;
      let ultimoError: string | null = null;
      for (const [n, original] of archivos.entries()) {
        setProgreso(`Preparando foto ${n + 1} de ${archivos.length}…`);
        const foto = await achicarFoto(original, 1600, "webp");
        const mime = detectarImagen(await primerosBytes(foto));
        if (!mime) {
          ultimoError = `“${original.name}” no es una foto que podamos usar (JPG, PNG o WebP).`;
          continue;
        }
        if (foto.size > espacio) {
          ultimoError = "Ya no queda espacio en este recuerdo (100 MB). Borra algo para seguir.";
          break;
        }
        setProgreso(`Subiendo foto ${n + 1} de ${archivos.length}…`);
        const r = await subir("imagen", foto, mime, null);
        if (r.ok) {
          ok++;
          espacio -= foto.size;
        } else {
          ultimoError = r.message;
          if (r.message.includes("espacio")) break;
        }
      }
      setProgreso(null);
      limpiarCampos();
      setResultado(
        ultimoError
          ? { ok: false, message: ok > 0 ? `Se guardaron ${ok} de ${archivos.length} fotos. ${ultimoError}` : ultimoError }
          : { ok: true, message: ok === 1 ? "Listo, la foto quedó guardada." : `Listo, se guardaron ${ok} fotos.` },
      );
      return;
    }

    const archivo = archivos[0]!;
    if (archivo.size > Math.min(ARCHIVO_MAX_BYTES, libre)) {
      setResultado({
        ok: false,
        message:
          archivo.size > ARCHIVO_MAX_BYTES
            ? "El archivo pesa más de 50 MB. Prueba con uno más corto."
            : `No alcanza el espacio: quedan ${formatearBytes(Math.max(0, libre))}.`,
      });
      return;
    }

    if (pestana === "audio") {
      const mime = detectarAudio(await primerosBytes(archivo));
      if (!mime) {
        setResultado({ ok: false, message: "Usa un audio en MP3, M4A, OGG (notas de voz de WhatsApp), WAV o WebM." });
        return;
      }
      setProgreso("Subiendo el audio…");
      const r = await subir("audio", archivo, mime, titulo || null);
      setProgreso(null);
      setResultado(r);
      if (r.ok) limpiarCampos();
      return;
    }

    // Chat: se revisa aquí mismo que sea un chat exportado antes de subirlo.
    if (archivo.size > CHAT_MAX_BYTES || !leerChatWhatsApp(await archivo.text(), 50)) {
      setResultado({
        ok: false,
        message:
          archivo.size > CHAT_MAX_BYTES
            ? "Ese chat es muy largo (más de 2 MB). Exporta uno más corto."
            : "Ese archivo no parece un chat exportado de WhatsApp. Sigue los pasos de arriba y sube el .txt.",
      });
      return;
    }
    setProgreso("Subiendo el chat…");
    const r = await subir("chat", archivo, "text/plain", titulo || null);
    setProgreso(null);
    setResultado(r);
    if (r.ok) limpiarCampos();
  }

  return (
    <div>
      <div role="tablist" aria-label="Qué quieres agregar" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {pestanas.map(({ key, label, Icon }) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={pestana === key}
            onClick={() => {
              setPestana(key);
              setResultado(null);
              limpiarCampos();
            }}
            className={`flex items-center justify-center gap-2 rounded-xl border-[1.5px] px-3 py-2.5 text-sm font-semibold ${
              pestana === key ? "border-acc bg-surface-2" : "border-border text-text-muted hover:text-text"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} role="tabpanel" className="mt-4 space-y-4" noValidate>
        {pestana === "fotos" && (
          <p className="text-sm text-text-muted">Puedes elegir varias a la vez. Las achicamos solas para que ocupen poco.</p>
        )}
        {pestana === "audio" && (
          <p className="text-sm text-text-muted">
            Una nota de voz, una canción o un saludo. Sirven las notas de voz de WhatsApp (guárdalas desde el chat) y las
            grabaciones del celular. Hasta 50 MB.
          </p>
        )}
        {pestana === "chat" && (
          <div className="rounded-2xl border border-border bg-surface p-4 text-sm">
            <p className="font-semibold">Cómo sacar el chat de WhatsApp</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-text-muted">
              <li>Abre el chat en WhatsApp y toca el nombre de la persona arriba.</li>
              <li>Baja y toca “Exportar chat”. Elige “Sin archivos”.</li>
              <li>Guárdalo en tu celular y súbelo aquí (es un archivo .txt).</li>
            </ol>
            <p className="mt-2 text-text-muted">Sube solo conversaciones que quieras y puedas compartir: también hablan otras personas.</p>
          </div>
        )}

        {pestana !== "fotos" && (
          <Field
            id={`${uid}-titulo`}
            label="Nombre (opcional)"
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            maxLength={120}
            placeholder={pestana === "audio" ? "La abuela cantando" : pestana === "chat" ? "Chat con la abuela" : "Su receta"}
          />
        )}

        {pestana === "texto" ? (
          <Field id={`${uid}-texto`} label="Texto">
            <textarea
              id={`${uid}-texto`}
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              maxLength={TEXTO_MAX}
              rows={5}
              className={`${inputClasses} py-3`}
            />
          </Field>
        ) : (
          <div>
            <label htmlFor={`${uid}-archivo`} className="block text-sm font-semibold">
              {pestana === "fotos" ? "Fotos" : "Archivo"}
            </label>
            <input
              key={pestana}
              ref={fileRef}
              id={`${uid}-archivo`}
              type="file"
              multiple={pestana === "fotos"}
              accept={
                pestana === "fotos"
                  ? "image/*"
                  : pestana === "audio"
                    ? "audio/*,.opus,.m4a,.ogg"
                    : "text/plain,.txt"
              }
              className="mt-2 block w-full text-sm text-text-muted file:mr-3 file:rounded-full file:border-0 file:bg-surface-2 file:px-4 file:py-2.5 file:text-sm file:font-semibold file:text-text"
            />
          </div>
        )}

        <button type="submit" disabled={ocupado} className={buttonClasses("cta", "md")}>
          <Upload className="h-4 w-4" aria-hidden="true" />
          {progreso ?? (pending ? "Guardando…" : "Agregar")}
        </button>
        <p aria-live="polite" className="sr-only">
          {progreso ?? ""}
        </p>
        {resultado && resultado.message && <Notice tone={resultado.ok ? "ok" : "error"}>{resultado.message}</Notice>}
      </form>
    </div>
  );
}
