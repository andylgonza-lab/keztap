import { ArrowLeft, CalendarClock, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Notice } from "@/components/ui/Field";
import { brand, hasWhatsapp, whatsappLink } from "@/config/brand";
import { requireUser } from "@/lib/auth";
import { hasSupabaseEnv } from "@/lib/env";
import {
  DIAS_GRACIA,
  estadoPlazo,
  formatearBytes,
  formatearFechaHora,
  leerPlan,
  planInfo,
  visibilidades,
  type TipoElemento,
  type Visibilidad,
} from "@/lib/recuerdos";
import { RENOVACION_ANUAL } from "@/lib/recuerdos";
import { formatCLP } from "@/lib/format";
import { BUCKET_RECUERDOS } from "@/lib/recuerdos-server";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";
import { Agregar } from "./Agregar";
import { DescargarTodo } from "./DescargarTodo";
import { Lista, type ItemLista } from "./Lista";
import { RecuerdoForm } from "./RecuerdoForm";

export const metadata: Metadata = { title: "Tu recuerdo" };

export default function EditarRecuerdoPage(props: PageProps<"/mi-espacio/recuerdo/[id]">) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 pb-16 sm:pt-12">
      <Link href="/mi-espacio" className="inline-flex items-center gap-1.5 rounded-lg text-sm text-text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a tu espacio
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">Tu recuerdo</h1>
      <p className="mt-2 max-w-2xl text-text-muted">
        Una voz que no quieres olvidar, una foto, una conversación. Guárdalas aquí y compártelas con quienes tú quieras.
      </p>
      <Suspense fallback={<div className="mt-8 h-96 rounded-[1.75rem] bg-surface-2" aria-hidden="true" />}>
        <Editor {...props} />
      </Suspense>
    </div>
  );
}

type Fila = {
  id: string;
  tipo: TipoElemento;
  titulo: string | null;
  storage_path: string | null;
  contenido_texto: string | null;
  tamano_bytes: number;
  chat_id: string | null;
};

async function Editor({ params, searchParams }: PageProps<"/mi-espacio/recuerdo/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();
  if (!hasSupabaseEnv()) {
    return (
      <div className="mt-8">
        <Notice>Tu espacio todavía no está disponible. Inténtalo de nuevo en un momento.</Notice>
      </div>
    );
  }

  const user = await requireUser(`/mi-espacio/recuerdo/${id}`);
  const supabase = await createClient();

  const { data: tag } = await supabase.from("tags").select("id, slug, tipo, estado, plan").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!tag || tag.tipo !== "recuerdo") notFound();

  // Columnas explícitas: pin_hash nunca es legible (ver 0007).
  const { data: mem } = await supabase
    .from("memories")
    .select("id, titulo, descripcion, visibilidad, tiene_pin, vence_at, portada_item_id, foto_item_id")
    .eq("tag_id", id)
    .maybeSingle();

  const { data: filas } = mem
    ? await supabase
        .from("memory_items")
        .select("id, tipo, titulo, storage_path, contenido_texto, tamano_bytes, chat_id")
        .eq("memory_id", mem.id)
        .order("orden")
        .order("created_at")
        .returns<Fila[]>()
    : { data: [] as Fila[] };
  const todas = filas ?? [];
  // Los archivos de un chat se cuentan dentro de su chat, no como elementos sueltos.
  const items = todas.filter((f) => !f.chat_id);
  const hijosDe = (id: string) => todas.filter((f) => f.chat_id === id);

  // Miniaturas y audios: enlaces que expiran en 1 hora.
  const rutas = items.filter((f) => (f.tipo === "imagen" || f.tipo === "audio") && f.storage_path).map((f) => f.storage_path!);
  const { data: firmadas } = rutas.length
    ? await supabase.storage.from(BUCKET_RECUERDOS).createSignedUrls(rutas, 3600)
    : { data: [] };
  const urlPorRuta = new Map((firmadas ?? []).filter((f) => !f.error && f.signedUrl).map((f) => [f.path, f.signedUrl]));

  const lista: ItemLista[] = items.map((f) => {
    const hijos = f.tipo === "chat" ? hijosDe(f.id) : [];
    const fotos = hijos.filter((h) => h.tipo === "imagen").length;
    const audios = hijos.filter((h) => h.tipo === "audio").length;
    return {
      id: f.id,
      tipo: f.tipo,
      titulo: f.titulo,
      tamano: f.tamano_bytes + (f.contenido_texto?.length ?? 0) + hijos.reduce((s, h) => s + h.tamano_bytes, 0),
      url: f.storage_path ? (urlPorRuta.get(f.storage_path) ?? null) : null,
      resumen:
        f.tipo === "texto" && f.contenido_texto
          ? f.contenido_texto.slice(0, 80)
          : hijos.length > 0
            ? `Chat con ${[fotos && `${fotos} ${fotos === 1 ? "foto" : "fotos"}`, audios && `${audios} ${audios === 1 ? "audio" : "audios"}`]
                .filter(Boolean)
                .join(" y ")}`
            : null,
    };
  });
  const usado = lista.reduce((s, i) => s + i.tamano, 0);
  const plan = leerPlan(tag.plan);
  const espacio = planInfo[plan].espacio;
  const pct = Math.min(100, Math.round((usado / espacio) * 100));
  const plazo = estadoPlazo(mem?.vence_at);
  const contacto = hasWhatsapp
    ? { href: whatsappLink(`Hola, quiero renovar mi recuerdo en ${brand.name}`), label: "Escríbenos por WhatsApp" }
    : { href: `mailto:${brand.email}`, label: `Escríbenos a ${brand.email}` };

  return (
    <div className="mt-8 space-y-6">
      {tag.estado === "perdida" && (
        <Notice tone="error">
          Esta tarjeta está reportada como perdida: por ahora nadie ve tu recuerdo al acercar el celular. Puedes volver a
          activarla desde tu espacio.
        </Notice>
      )}
      {sp.nueva === "1" && !mem && (
        <Notice tone="ok">Te damos la bienvenida a {brand.name}. Tu tarjeta ya está conectada. Empieza poniéndole un nombre.</Notice>
      )}

      {mem && plazo && plazo.estado !== "vigente" && (
        <Notice tone={plazo.estado === "vencido" ? "error" : "info"}>
          <span className="flex items-start gap-2">
            <CalendarClock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {plazo.estado === "por_vencer"
                ? `Tu recuerdo se muestra hasta el ${formatearFechaHora(mem.vence_at!)} (quedan ${plazo.dias} días). Renovarlo por 1 año cuesta ${formatCLP(RENOVACION_ANUAL)}. Para renovarlo, `
                : `Su plazo venció el ${formatearFechaHora(mem.vence_at!)} y nadie más puede verlo. Guardamos tus archivos ${plazo.diasGracia} días más: descárgalos o renuévalo. Para renovarlo, `}
              <a href={contacto.href} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-4">
                {contacto.label.charAt(0).toLowerCase() + contacto.label.slice(1)}
              </a>
              .
            </span>
          </span>
        </Notice>
      )}

      <Seccion titulo="Tu recuerdo">
        <RecuerdoForm
          tagId={tag.id}
          tienePin={mem?.tiene_pin === true}
          nuevo={!mem}
          initial={{
            titulo: mem?.titulo ?? "",
            descripcion: mem?.descripcion ?? "",
            visibilidad: (visibilidades as readonly string[]).includes(mem?.visibilidad ?? "")
              ? (mem!.visibilidad as Visibilidad)
              : "privada",
          }}
        />
      </Seccion>

      <Seccion titulo="Agregar">
        {mem ? (
          <Agregar tagId={tag.id} userId={user.id} memoryId={mem.id} usado={usado} plan={plan} />
        ) : (
          <p className="text-sm text-text-muted">Primero ponle un nombre a tu recuerdo y guárdalo.</p>
        )}
      </Seccion>

      {mem && (
        <Seccion titulo="Lo que guardaste">
          <div className="mb-5">
            <div className="flex justify-between text-sm">
              <span className="font-semibold">
                Espacio usado <span className="font-normal text-text-muted">· {planInfo[plan].label}</span>
              </span>
              <span className="text-text-muted">
                {formatearBytes(usado)} de {formatearBytes(espacio)}
              </span>
            </div>
            <div
              className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface-2"
              role="progressbar"
              aria-label="Espacio usado"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
            >
              <div className={`h-full rounded-full ${pct >= 90 ? "bg-semaforo-amarillo" : "bg-recuerdo"}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
          <Lista tagId={tag.id} items={lista} portadaId={mem.portada_item_id} fotoId={mem.foto_item_id} />
          {lista.length > 0 && (
            <div className="mt-6 border-t border-border pt-5">
              <p className="mb-3 text-sm text-text-muted">Guarda una copia de todo en tu computador o celular, cuando quieras.</p>
              <DescargarTodo tagId={tag.id} />
            </div>
          )}
        </Seccion>
      )}

      <p className="flex items-start gap-2 text-sm text-text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        <span>
          Tus archivos se guardan en un lugar privado. Cada vez que alguien abre tu recuerdo, los enlaces duran solo un
          rato.{" "}
          {mem?.vence_at
            ? `Se muestra hasta el ${formatearFechaHora(mem.vence_at)}: 3 años desde que dejaste lista tu tarjeta. Después se renueva por ${formatCLP(RENOVACION_ANUAL)} al año.`
            : `Se muestra durante 3 años desde que dejaste lista tu tarjeta. Después se renueva por ${formatCLP(RENOVACION_ANUAL)} al año.`}{" "}
          Si no se renueva, guardamos los archivos {DIAS_GRACIA} días más para que los descargues.
        </span>
      </p>
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur sm:p-7">
      <h2 className="mb-5 font-display text-xl font-bold">{titulo}</h2>
      {children}
    </section>
  );
}
