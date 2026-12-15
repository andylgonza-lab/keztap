import { ExternalLink, LayoutDashboard, LogOut, Pencil, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";
import { brand } from "@/config/brand";
import { productColors, type ProductKind } from "@/config/design-tokens";
import { requireUser } from "@/lib/auth";
import { hasAccountConsents } from "@/lib/consents";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { parseSlugInput, tagEstadoLabel, tagTipoLabel, type TagEstado } from "@/lib/tags";
import { aceptarTerminos, cambiarEstadoTarjeta, salir } from "./actions";
import { ActivateForm } from "./ActivateForm";
import { BusquedaPanel } from "./sos/[id]/BusquedaPanel";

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

type TagRow = { id: string; slug: string; tipo: ProductKind; estado: TagEstado; activada_at: string | null };

async function Panel({ searchParams }: Pick<PageProps<"/mi-espacio">, "searchParams">) {
  const sp = await searchParams;
  if (!hasSupabaseEnv()) {
    return <Notice>Tu espacio todavía no está disponible. Inténtalo de nuevo en un momento.</Notice>;
  }
  const user = await requireUser();
  const supabase = await createClient();

  if (!(await hasAccountConsents(supabase, user.id))) return <AcceptTerms />;

  const [{ data: tags, error }, { data: cards }, { data: sosPerfiles }, { data: mascotas }, { data: esAdmin }] = await Promise.all([
    supabase
      .from("tags")
      .select("id, slug, tipo, estado, activada_at")
      .eq("owner_id", user.id)
      .order("activada_at", { ascending: false })
      .returns<TagRow[]>(),
    supabase.from("card_profiles").select("tag_id, nombre, publicado").eq("owner_id", user.id),
    supabase.from("sos_profiles").select("tag_id, nombre, publicado, buscando_desde").eq("owner_id", user.id),
    supabase.from("pet_profiles").select("tag_id, nombre, publicado, buscando_desde").eq("owner_id", user.id),
    supabase.rpc("soy_admin"),
  ]);

  if (error) {
    console.error("[mi-espacio] tags", error.code);
    return <Notice tone="error">Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.</Notice>;
  }

  const visits = await countRecentVisits(supabase, (tags ?? []).map((t) => t.id));
  const cardByTag = new Map([...(cards ?? []), ...(sosPerfiles ?? []), ...(mascotas ?? [])].map((c) => [c.tag_id as string, c]));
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
          <ul className="mt-4 space-y-4">
            {tags!.map((t) => (
              <TagCard key={t.id} tag={t} visits={visits.get(t.id) ?? 0} card={cardByTag.get(t.id)} />
            ))}
          </ul>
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
          Solo necesitas el enlace de tu tarjeta y el código que viene en el empaque. Es un minuto.
        </p>
        <ActivateForm initialSlug={prefill} primary={!hasTags} />
      </section>
    </>
  );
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
}: {
  tag: TagRow;
  visits: number;
  card?: { nombre: unknown; publicado: unknown; buscando_desde?: unknown };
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
          : null;
  const editable = editHref !== null && tag.estado !== "suspendida";

  return (
    <li className="rounded-[1.5rem] border border-border bg-surface/80 p-5 backdrop-blur">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="h-10 w-1.5 rounded-full" style={{ background: color }} aria-hidden="true" />
          <div>
            <p className="font-semibold">{tagTipoLabel[tag.tipo]}</p>
            <p className="text-sm text-text-muted">
              {card?.nombre ? String(card.nombre) : "Sin datos todavía"}
              {card && card.publicado === false ? " · oculta" : ""}
            </p>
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
    </li>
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
