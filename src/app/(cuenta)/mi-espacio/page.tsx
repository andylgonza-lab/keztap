import { ExternalLink, LayoutDashboard, LogOut, Pencil, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EstadoChip } from "@/components/profile/VehicleDocsView";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";
import { brand } from "@/config/brand";
import { productColors, type ProductKind } from "@/config/design-tokens";
import { requireUser } from "@/lib/auth";
import { hasAccountConsents } from "@/lib/consents";
import { docInfo, estadoVencimiento, formatearPatente, textoVencimiento, type DocTipo, type EstadoVencimiento } from "@/lib/conductor";
import { hasSupabaseEnv } from "@/lib/env";
import { formatCLP } from "@/lib/format";
import { RENOVACION_ANUAL } from "@/lib/recuerdos";
import { estadoPlazo, formatearFechaHora, leerPlan, planInfo, type EstadoPlazo } from "@/lib/recuerdos";
import { createClient } from "@/lib/supabase/server";
import { parseSlugInput, tagEstadoLabel, tagTipoLabel, type TagEstado } from "@/lib/tags";
import { aceptarTerminos, cambiarEstadoTarjeta, salir } from "./actions";
import { ActivateForm } from "./ActivateForm";
import { TarjetasPanel, type Mosaico } from "./TarjetasPanel";
import { BusquedaPanel } from "./sos/[id]/BusquedaPanel";

const fechaCorta = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", day: "numeric", month: "short", year: "numeric" });
const fechaHora = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "long", timeStyle: "short" });

export const metadata: Metadata = { title: "Tu espacio" };

export default function MiEspacioPage({ searchParams }: PageProps<"/mi-espacio">) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 pb-16 sm:pt-12">
      <Suspense fallback={<PanelSkeleton />}>
        <Panel searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type TagRow = { id: string; slug: string; tipo: ProductKind; estado: TagEstado; activada_at: string | null; plan: string };

async function Panel({ searchParams }: Pick<PageProps<"/mi-espacio">, "searchParams">) {
  const sp = await searchParams;
  if (!hasSupabaseEnv()) {
    return <Notice>Tu espacio todavía no está disponible. Inténtalo de nuevo en un momento.</Notice>;
  }
  const user = await requireUser();
  const supabase = await createClient();

  if (!(await hasAccountConsents(supabase, user.id))) return <AcceptTerms />;

  const [{ data: tags, error }, { data: cards }, { data: sosPerfiles }, { data: mascotas }, { data: vehiculos }, { data: docs }, { data: recuerdos }, { data: esAdmin }] =
    await Promise.all([
    supabase
      .from("tags")
      .select("id, slug, tipo, estado, activada_at, plan")
      .eq("owner_id", user.id)
      .order("activada_at", { ascending: false })
      .returns<TagRow[]>(),
    supabase.from("card_profiles").select("tag_id, nombre, publicado").eq("owner_id", user.id),
    supabase.from("sos_profiles").select("tag_id, nombre, publicado, buscando_desde").eq("owner_id", user.id),
    supabase.from("pet_profiles").select("tag_id, nombre, publicado, buscando_desde").eq("owner_id", user.id),
    supabase.from("vehicles").select("id, tag_id, patente, tiene_pin").eq("owner_id", user.id),
    supabase.from("vehicle_documents").select("vehicle_id, tipo, fecha_vencimiento").eq("owner_id", user.id),
    supabase.from("memories").select("tag_id, titulo, visibilidad, vence_at").eq("owner_id", user.id),
    supabase.rpc("soy_admin"),
  ]);

  if (error) {
    console.error("[mi-espacio] tags", error.code);
    return <Notice tone="error">Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.</Notice>;
  }

  const visits = await countRecentVisits(supabase, (tags ?? []).map((t) => t.id));
  const autos = (vehiculos ?? []).map((v) => ({ tag_id: v.tag_id as string, nombre: formatearPatente(v.patente), publicado: v.tiene_pin }));
  const memorias = (recuerdos ?? []).map((m) => ({ tag_id: m.tag_id as string, nombre: m.titulo, publicado: m.visibilidad !== "privada" }));
  const plazoPorTag = new Map((recuerdos ?? []).map((m) => [m.tag_id as string, { vence: m.vence_at as string | null, p: estadoPlazo(m.vence_at) }]));
  const cardByTag = new Map([...(cards ?? []), ...(sosPerfiles ?? []), ...(mascotas ?? []), ...autos, ...memorias].map((c) => [c.tag_id as string, c]));
  const avisosPorTag = avisosDeVencimiento(vehiculos ?? [], docs ?? []);
  const firstName =
    (cards ?? []).map((c) => String(c.nombre).split(/\s+/)[0]).find(Boolean) ?? user.name?.split(/\s+/)[0];
  const hasTags = (tags ?? []).length > 0;
  const prefill = typeof sp.activar === "string" ? (parseSlugInput(sp.activar) ?? "") : "";

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
            {firstName ? `Hola, ${firstName}` : "Hola"}
          </h1>
          <p className="mt-2 text-text-muted">
            {hasTags ? "Este es tu espacio. Desde aquí cuidas lo que muestran tus tarjetas." : `Te damos la bienvenida a ${brand.name}.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {esAdmin === true && (
            <Link href="/admin" className={buttonClasses("ghost", "md", "px-3")}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" /> Administración
            </Link>
          )}
          <form action={salir}>
            <button type="submit" className={buttonClasses("ghost", "md", "px-3")}>
              <LogOut className="h-4 w-4" aria-hidden="true" /> Salir
            </button>
          </form>
        </div>
      </div>

      {sp.lista === "1" && (
        <div className="mt-6">
          <Notice tone="ok">Listo, tu tarjeta ya está conectada.</Notice>
        </div>
      )}

      {hasTags && (
        <section aria-labelledby="mis-tarjetas" className="mt-10">
          <h2 id="mis-tarjetas" className="font-display text-xl font-bold">
            Tus tarjetas
          </h2>
          <div className="mt-4">
            <TarjetasPanel
              inicial={typeof sp.tarjeta === "string" ? sp.tarjeta : null}
              items={tags!.map((t) => {
                const card = cardByTag.get(t.id);
                const plazo = plazoPorTag.get(t.id);
                const avisos = avisosPorTag.get(t.id);
                return {
                  id: t.id,
                  tipo: t.tipo,
                  label: tagTipoLabel[t.tipo],
                  nombre:
                    (card?.nombre ? String(card.nombre) : "Sin datos todavía") +
                    (t.tipo === "recuerdo" && leerPlan(t.plan) === "premium" ? " · Premium" : ""),
                  aviso: avisoDe(t, card, avisos, plazo?.p ?? null),
                  extra: t.tipo === "recuerdo" && plazo?.vence ? `Hasta el ${fechaCorta.format(new Date(plazo.vence))}` : undefined,
                  detalle: <TagCard tag={t} visits={visits.get(t.id) ?? 0} card={card} avisos={avisos} plazo={plazo} />,
                };
              })}
            />
          </div>
        </section>
      )}

      <section
        id="activar"
        aria-labelledby="activar-titulo"
        className="mt-10 scroll-mt-24 rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur sm:p-7"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-acc" aria-hidden="true" />
          <h2 id="activar-titulo" className="font-display text-xl font-bold">
            {hasTags ? "¿Tienes otra tarjeta?" : "Deja lista tu tarjeta"}
          </h2>
        </div>
        <p className="mt-2 mb-5 text-sm text-text-muted">
          Solo necesitas el enlace de tu tarjeta y el código de activación que viene en tu instructivo. Es un minuto.
        </p>
        <ActivateForm initialSlug={prefill} primary={!hasTags} />
      </section>
    </>
  );
}

type Aviso = { label: string; v: EstadoVencimiento };

/** Lo más importante de cada tarjeta, para su caja en el mosaico. */
function avisoDe(
  tag: TagRow,
  card: { nombre: unknown; publicado: unknown; buscando_desde?: unknown } | undefined,
  docs: Aviso[] | undefined,
  plazo: EstadoPlazo | null,
): Mosaico["aviso"] {
  if (tag.estado === "perdida") return { texto: "Reportada como perdida", tono: "alerta" };
  if (tag.estado === "suspendida") return { texto: "En pausa", tono: "info" };
  if (typeof card?.buscando_desde === "string") return { texto: "Modo búsqueda activo", tono: "alerta" };
  if (!card) return { texto: "Falta completar", tono: "info" };
  if (tag.tipo === "conductor") {
    const vencidos = (docs ?? []).filter((d) => d.v.estado === "vencido").length;
    if (vencidos > 0) return { texto: vencidos === 1 ? "1 documento vencido" : `${vencidos} documentos vencidos`, tono: "alerta" };
    if ((docs ?? []).some((d) => d.v.estado === "por_vencer")) return { texto: "Un documento vence pronto", tono: "info" };
    if (card.publicado === false) return { texto: "Falta tu clave", tono: "info" };
  }
  if (tag.tipo === "recuerdo" && plazo) {
    if (plazo.estado === "vencido") return { texto: "Plazo vencido", tono: "alerta" };
    if (plazo.estado === "por_vencer") return { texto: "Renuévalo pronto", tono: "info" };
  }
  if (card.publicado === false && tag.tipo !== "recuerdo") return { texto: "Oculta", tono: "info" };
  return { texto: tagEstadoLabel[tag.estado], tono: "ok" };
}

/** Semáforo de vencimientos por tarjeta de conductor: primero lo más urgente. */
function avisosDeVencimiento(
  vehiculos: { id: string; tag_id: string }[],
  docs: { vehicle_id: string; tipo: string; fecha_vencimiento: string | null }[],
) {
  const tagPorVehiculo = new Map(vehiculos.map((v) => [v.id, v.tag_id]));
  const avisos = new Map<string, Aviso[]>();
  for (const d of docs) {
    const tagId = tagPorVehiculo.get(d.vehicle_id);
    const info = docInfo[d.tipo as DocTipo];
    const v = estadoVencimiento(d.fecha_vencimiento);
    if (!tagId || !info || !v) continue;
    avisos.set(tagId, [...(avisos.get(tagId) ?? []), { label: info.label, v }]);
  }
  for (const lista of avisos.values()) lista.sort((a, b) => a.v.dias - b.v.dias);
  return avisos;
}

/** Visitas de los últimos 30 días por tarjeta (RLS: solo de sus propias tarjetas). */
async function countRecentVisits(supabase: Awaited<ReturnType<typeof createClient>>, tagIds: string[]) {
  const desde = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const counts = await Promise.all(
    tagIds.map(async (id) => {
      const { count } = await supabase
        .from("scan_events")
        .select("id", { count: "exact", head: true })
        .eq("tag_id", id)
        .gte("escaneado_at", desde);
      return [id, count ?? 0] as const;
    }),
  );
  return new Map(counts);
}

function TagCard({
  tag,
  visits,
  card,
  avisos,
  plazo,
}: {
  tag: TagRow;
  visits: number;
  card?: { nombre: unknown; publicado: unknown; buscando_desde?: unknown };
  avisos?: Aviso[];
  plazo?: { vence: string | null; p: EstadoPlazo | null };
}) {
  const color = productColors[tag.tipo];
  const lost = tag.estado === "perdida";
  const editHref =
    tag.tipo === "presentacion"
      ? `/mi-espacio/tarjeta/${tag.id}`
      : tag.tipo === "sos"
        ? `/mi-espacio/sos/${tag.id}`
        : tag.tipo === "mascota"
          ? `/mi-espacio/mascota/${tag.id}`
          : tag.tipo === "conductor"
            ? `/mi-espacio/conductor/${tag.id}`
            : tag.tipo === "recuerdo"
              ? `/mi-espacio/recuerdo/${tag.id}`
              : null;
  const editable = editHref !== null && tag.estado !== "suspendida";

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="h-10 w-1.5 rounded-full" style={{ background: color }} aria-hidden="true" />
          <div>
            <p className="font-semibold">{tagTipoLabel[tag.tipo]}</p>
            <p className="text-sm text-text-muted">
              {card?.nombre ? String(card.nombre) : "Sin datos todavía"}
              {card && card.publicado === false ? (tag.tipo === "conductor" ? " · falta tu clave" : tag.tipo === "recuerdo" ? " · solo tú lo ves" : " · oculta") : ""}
            </p>
            {tag.tipo === "recuerdo" && (
              <p className="text-xs text-text-muted">
                {planInfo[leerPlan(tag.plan)].label} · {leerPlan(tag.plan) === "premium" ? "250 MB, chats completos" : "100 MB, chats solo texto"}
              </p>
            )}
          </div>
        </div>
        <span
          className={`rounded-full border px-3 py-1 text-xs font-semibold ${
            lost ? "border-danger/50 bg-danger/10 text-danger-text" : "border-border bg-surface-2"
          }`}
        >
          {tagEstadoLabel[tag.estado]}
        </span>
      </div>

      {(tag.tipo === "sos" || tag.tipo === "mascota") && card && tag.estado === "activa" && (
        <BusquedaPanel
          compact
          tipo={tag.tipo === "mascota" ? "mascota" : "sos"}
          tagId={tag.id}
          publicado={card.publicado === true}
          buscandoDesde={typeof card.buscando_desde === "string" ? fechaHora.format(new Date(card.buscando_desde)) : null}
        />
      )}

      {avisos && avisos.length > 0 && (
        <ul className="mt-4 divide-y divide-border rounded-xl border border-border" aria-label="Vencimiento de tus documentos">
          {avisos.map((a) => (
            <li key={a.label} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 text-sm">
              <span className="font-medium">{a.label}</span>
              <EstadoChip estado={a.v.estado}>{textoVencimiento(a.v)}</EstadoChip>
            </li>
          ))}
        </ul>
      )}

      {plazo?.p && plazo.vence && plazo.p.estado !== "vigente" && (
        <div className="mt-4">
          <Notice tone={plazo.p.estado === "vencido" ? "error" : "info"}>
            {plazo.p.estado === "vencido"
              ? `El plazo de este recuerdo venció. Tienes ${plazo.p.diasGracia} días para descargarlo o renovarlo.`
              : `Este recuerdo se muestra hasta el ${formatearFechaHora(plazo.vence)}. Renovarlo por 1 año cuesta ${formatCLP(RENOVACION_ANUAL)}: escríbenos.`}
          </Notice>
        </div>
      )}

      <p className="mt-4 text-sm text-text-muted">
        {visits === 1 ? "1 visita" : `${visits} visitas`} en los últimos 30 días
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        {editable ? (
          <Link href={editHref!} className={buttonClasses("secondary", "md")}>
            <Pencil className="h-4 w-4" aria-hidden="true" />
            {card ? "Editar mis datos" : "Completar mis datos"}
          </Link>
        ) : (
          editHref === null && (
            <p className="rounded-full bg-surface-2 px-4 py-2.5 text-sm text-text-muted">
              Muy pronto podrás completar sus datos aquí.
            </p>
          )
        )}
        <a
          href={`/c/${tag.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className={buttonClasses("ghost", "md", "px-3")}
        >
          <ExternalLink className="h-4 w-4" aria-hidden="true" /> Ver mi página
          <span className="sr-only">(se abre en una pestaña nueva)</span>
        </a>
      </div>

      {(tag.estado === "activa" || lost) && (
        <form action={cambiarEstadoTarjeta} className="mt-4 border-t border-border pt-4">
          <input type="hidden" name="id" value={tag.id} />
          <input type="hidden" name="estado" value={lost ? "activa" : "perdida"} />
          <p className="text-sm text-text-muted">
            {lost
              ? "Mientras esté reportada como perdida, nadie ve tus datos al acercar el celular."
              : "¿La perdiste? Repórtala y dejará de mostrar tus datos al instante."}
          </p>
          <button
            type="submit"
            className="mt-2 rounded-lg text-sm font-semibold underline underline-offset-4 hover:text-acc"
          >
            {lost ? "La encontré, volver a activarla" : "Reportar como perdida"}
          </button>
        </form>
      )}
    </div>
  );
}

function AcceptTerms() {
  return (
    <section className="rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur sm:p-7">
      <h1 className="font-display text-2xl font-bold">Antes de seguir</h1>
      <p className="mt-2 text-text-muted">
        Actualizamos nuestros términos y nuestra política de privacidad. Léelos con calma y, si estás de acuerdo,
        acéptalos para entrar a tu espacio.
      </p>
      <form action={aceptarTerminos} className="mt-5 space-y-4">
        <label className="flex cursor-pointer items-start gap-3 text-sm">
          <input type="checkbox" name="acepta" required className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--acc)]" />
          <span>
            Acepto los{" "}
            <Link href="/terminos" target="_blank" className="font-semibold underline underline-offset-4">
              términos y condiciones
            </Link>{" "}
            y la{" "}
            <Link href="/privacidad" target="_blank" className="font-semibold underline underline-offset-4">
              política de privacidad
            </Link>
            .
          </span>
        </label>
        <button type="submit" className={buttonClasses("cta", "md")}>
          Aceptar y seguir
        </button>
      </form>
    </section>
  );
}

function PanelSkeleton() {
  return (
    <div className="space-y-6" aria-hidden="true">
      <div className="h-10 w-48 rounded-xl bg-surface-2" />
      <div className="h-5 w-72 max-w-full rounded bg-surface-2" />
      <div className="h-40 rounded-[1.5rem] bg-surface-2" />
    </div>
  );
}
