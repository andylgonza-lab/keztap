import { Clock, EyeOff, Lock, Sparkles } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { CardProfileView } from "@/components/profile/CardProfileView";
import { MemoryView } from "@/components/profile/MemoryView";
import { RecuerdoGate } from "@/components/profile/RecuerdoGate";
import { ClaveGate } from "@/components/profile/ClaveGate";
import { PetProfileView } from "@/components/profile/PetProfileView";
import { SosProfileView } from "@/components/profile/SosProfileView";
import { VehicleDocsView } from "@/components/profile/VehicleDocsView";
import { buttonClasses } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Field";
import { brand } from "@/config/brand";
import type { ProductKind } from "@/config/design-tokens";
import { getCurrentUser } from "@/lib/auth";
import type { CardData } from "@/lib/card";
import { leerVehiculoAbierto, MINUTOS_ENLACE } from "@/lib/conductor-server";
import { avatarPublicUrl, hasSupabaseEnv } from "@/lib/env";
import { getClientIp, hashIp, rateLimit } from "@/lib/rate-limit";
import { parseOrigen, recordScan } from "@/lib/scans";
import { SLUG_PATTERN } from "@/lib/slug";
import { getNetwork, type SocialLink } from "@/lib/social";
import { especies, sexos, type PetData } from "@/lib/mascota";
import { estadoPlazo, type RecuerdoAbierto } from "@/lib/recuerdos";
import { leerRecuerdoAbierto, MINUTOS_ENLACE_RECUERDO } from "@/lib/recuerdos-server";
import { limpiarComoAyudar, type SosData } from "@/lib/sos";
import { createAdminClient } from "@/lib/supabase/admin";
import { createPublicClient } from "@/lib/supabase/public";
import { createClient } from "@/lib/supabase/server";
import { abrirDocumentos, abrirRecuerdo } from "./actions";

/**
 * Página pública de cada tarjeta: https://keztap.cl/c/[slug]
 * Sin header del sitio ni botones flotantes (CLAUDE.md §5.5/§5.6), pero
 * respeta los colores que eligió quien la visita. No se indexa en buscadores.
 */
export const metadata: Metadata = {
  title: { absolute: `Tarjeta · ${brand.name}` },
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer",
};

export default function TagPage(props: PageProps<"/c/[slug]">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="relative flex items-center justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        <Link href="/" aria-label={`${brand.name}, conocer más`} className="rounded-lg opacity-90 hover:opacity-100">
          <Logo gradientId="logo-tag" className="scale-90 origin-left" />
        </Link>
      </header>
      <main id="contenido" className="flex flex-1 flex-col items-center px-4 pt-6 pb-10">
        <div className="w-full max-w-md">
          <Suspense fallback={<CardSkeleton />}>
            <TagContent {...props} />
          </Suspense>
        </div>
      </main>
      <footer className="px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-sm text-text-muted">
        Hecho con {brand.name} ·{" "}
        <Link href="/" className="font-semibold text-text underline underline-offset-4">
          Quiero la mía
        </Link>
      </footer>
    </div>
  );
}

type EstadoPublico = { tipo: ProductKind; estado: "sin_activar" | "activa" | "no_disponible" };

type PerfilPublico = {
  nombre: string;
  cargo: string | null;
  empresa: string | null;
  bio: string | null;
  telefono: string | null;
  whatsapp: string | null;
  email: string | null;
  sitio_web: string | null;
  redes: unknown;
  avatar_path: string | null;
};

async function TagContent({ params, searchParams }: PageProps<"/c/[slug]">) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  if (!SLUG_PATTERN.test(slug)) notFound();

  const ip = await getClientIp();
  if (!rateLimit(`c:${ip}`, 60, 60 * 1000)) {
    return (
      <Message icon={<Clock className="h-6 w-6" />} title="Un momento, por favor">
        Recibimos muchas visitas seguidas desde tu conexión. Espera un minuto y vuelve a intentar.
      </Message>
    );
  }

  if (!hasSupabaseEnv()) return <Unavailable />;

  const supabase = createPublicClient();
  const { data: estado, error } = await supabase.rpc("estado_publico_tag", { p_slug: slug });
  if (error) {
    console.error("[c] estado", error.code);
    return <Unavailable />;
  }
  if (!estado) notFound();
  const { tipo, estado: e } = estado as EstadoPublico;

  if (e === "sin_activar") {
    return (
      <Message icon={<Sparkles className="h-6 w-6" />} title="Esta tarjeta todavía no está lista">
        <p>Si es tuya, déjala lista en un par de minutos. Solo necesitas el código de activación de tu instructivo.</p>
        <Link
          href={`/mi-espacio?activar=${encodeURIComponent(slug)}#activar`}
          className={buttonClasses("cta", "md", "mt-6")}
        >
          Dejarla lista
        </Link>
      </Message>
    );
  }

  if (e === "no_disponible") {
    return (
      <Message icon={<EyeOff className="h-6 w-6" />} title="Esta tarjeta no está disponible">
        Su dueño la pausó o la reportó como perdida. Si la encontraste, gracias por tu ayuda: puedes escribirnos a{" "}
        <a href={`mailto:${brand.email}`} className="font-semibold text-text underline underline-offset-4">
          {brand.email}
        </a>
        .
      </Message>
    );
  }

  // Desde aquí la tarjeta está funcionando: contamos la visita después de responder.
  const ipHash = hashIp(ip);
  const origen = parseOrigen(sp.o);
  after(() => recordScan(slug, origen, ipHash));

  if (tipo === "sos") return <SosContent slug={slug} />;
  if (tipo === "mascota") return <MascotaContent slug={slug} />;
  if (tipo === "conductor") return <ConductorContent slug={slug} comoVisita={sp.visita === "1"} />;
  if (tipo === "recuerdo") return <RecuerdoContent slug={slug} comoVisita={sp.visita === "1"} />;

  if (tipo !== "presentacion") {
    return (
      <Message icon={<Clock className="h-6 w-6" />} title="Muy pronto">
        Esta página estará lista muy pronto.
      </Message>
    );
  }

  const { data: perfil, error: perfilError } = await supabase.rpc("perfil_publico_presentacion", { p_slug: slug });
  if (perfilError) {
    console.error("[c] perfil", perfilError.code);
    return <Unavailable />;
  }
  if (!perfil) {
    return (
      <Message icon={<Clock className="h-6 w-6" />} title="Aún no hay nada que mostrar">
        Su dueño todavía está completando esta página. Vuelve a intentarlo más tarde.
      </Message>
    );
  }

  const p = perfil as PerfilPublico;
  const card: CardData = {
    nombre: p.nombre,
    cargo: p.cargo,
    empresa: p.empresa,
    bio: p.bio,
    telefono: p.telefono,
    whatsapp: p.whatsapp,
    email: p.email,
    sitioWeb: p.sitio_web,
    redes: sanitizeRedes(p.redes),
    avatarUrl: avatarPublicUrl(p.avatar_path),
  };

  return (
    <div className="overflow-hidden rounded-[2rem] border border-border bg-surface/80 backdrop-blur">
      <CardProfileView card={card} live />
    </div>
  );
}

/** Pulsera SOS: siempre muestra los números de emergencia, aunque falten datos. */
async function SosContent({ slug }: { slug: string }) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("perfil_publico_sos", { p_slug: slug });
  if (error) {
    console.error("[c] sos", error.code);
    return <Unavailable />;
  }
  const p = (data ?? { lista: false }) as Partial<SosData> & {
    lista?: boolean;
  };
  const contactos = Array.isArray(p.contactos)
    ? p.contactos
        .filter(
          (c) => c && typeof c.nombre === "string" && typeof c.telefono === "string" && /^\+?[0-9 ]{8,16}$/.test(c.telefono),
        )
        .slice(0, 5)
    : [];
  const sos: SosData = {
    ...p,
    como_ayudar: limpiarComoAyudar(p.como_ayudar),
    como_ayudar_texto: typeof p.como_ayudar_texto === "string" ? p.como_ayudar_texto : undefined,
    buscando_desde: typeof p.buscando_desde === "string" ? p.buscando_desde : undefined,
    contactos,
  };

  return (
    <>
      {/* Modo búsqueda: borde rojo de toda la pantalla que late lento (fijo con "reducir movimiento").
          Va fuera de la tarjeta: su desenfoque encerraría un elemento "fixed". */}
      {sos.buscando_desde && <div className="sos-borde-alerta pointer-events-none fixed inset-0 z-50" aria-hidden="true" />}
      <div
        className={`overflow-hidden rounded-[2rem] border bg-surface/80 backdrop-blur ${sos.buscando_desde ? "border-2 border-danger" : "border-border"}`}
      >
        {!p.lista && (
          <div className="px-5 pt-6 sm:px-6">
            <Notice>Esta pulsera todavía no tiene sus datos listos. Si es una emergencia, llama a uno de estos números.</Notice>
          </div>
        )}
        <SosProfileView data={sos} live />
      </div>
    </>
  );
}

/** Placa de mascota: su ficha y a quién llamar. */
async function MascotaContent({ slug }: { slug: string }) {
  const supabase = createPublicClient();
  const { data, error } = await supabase.rpc("perfil_publico_mascota", { p_slug: slug });
  if (error) {
    console.error("[c] mascota", error.code);
    return <Unavailable />;
  }
  const p = (data ?? { lista: false }) as Record<string, unknown> & { lista?: boolean };
  if (!p.lista) {
    return (
      <Message icon={<Clock className="h-6 w-6" />} title="Esta placa todavía no está lista">
        Su familia aún no completa sus datos. Si encontraste a esta mascota, gracias por ayudar: vuelve a intentarlo más tarde.
      </Message>
    );
  }
  const str = (k: string) => (typeof p[k] === "string" ? (p[k] as string) : undefined);
  const pet: PetData = {
    nombre: str("nombre"),
    especie: (especies as readonly string[]).includes(str("especie") ?? "") ? (str("especie") as PetData["especie"]) : undefined,
    raza: str("raza"),
    color: str("color"),
    sexo: (sexos as readonly string[]).includes(str("sexo") ?? "") ? (str("sexo") as PetData["sexo"]) : undefined,
    sector: str("sector"),
    cuidados: str("cuidados"),
    salud: str("salud"),
    tiene_microchip: p.tiene_microchip === true,
    recompensa: p.recompensa === true,
    fotoUrl: avatarPublicUrl(str("foto_path")),
    buscando_desde: str("buscando_desde"),
    contactos: sanitizeContactos(p.contactos),
  };

  return (
    <>
      {/* Modo búsqueda: borde rojo de toda la pantalla (fuera de la tarjeta, ver SosContent). */}
      {pet.buscando_desde && <div className="sos-borde-alerta pointer-events-none fixed inset-0 z-50" aria-hidden="true" />}
      <div
        className={`overflow-hidden rounded-[2rem] border bg-surface/80 backdrop-blur ${pet.buscando_desde ? "border-2 border-danger" : "border-border"}`}
      >
        <PetProfileView data={pet} live />
      </div>
    </>
  );
}

/**
 * Tarjeta de conductor. Sin la clave no se muestra nada del vehículo (ni la patente).
 * Excepción: si quien mira inició sesión y es la dueña, se abre directo en su celular
 * (útil en un control: no tiene que escribir la clave delante de nadie).
 * Con ?visita=1 la dueña ve lo mismo que cualquier otra persona.
 */
async function ConductorContent({ slug, comoVisita }: { slug: string; comoVisita: boolean }) {
  const conClave = (otraCuenta = false) => (
    <div className="overflow-hidden rounded-[2rem] border border-border bg-surface/80 backdrop-blur">
      {otraCuenta && <OtraCuenta />}
      <ClaveGate slug={slug} action={abrirDocumentos} minutos={MINUTOS_ENLACE} />
    </div>
  );
  if (comoVisita) return conClave();

  const user = await getCurrentUser();
  if (!user) return conClave();

  // RLS: solo encuentra la tarjeta y el vehículo si son de esta persona.
  const supabase = await createClient();
  const { data: tag } = await supabase.from("tags").select("id").eq("slug", slug).eq("owner_id", user.id).maybeSingle();
  if (!tag) return conClave(true);
  const { data: veh } = await supabase.from("vehicles").select("id").eq("tag_id", tag.id).maybeSingle();
  if (!veh) {
    return (
      <Message icon={<Sparkles className="h-6 w-6" />} title="Tu tarjeta todavía no tiene datos">
        <p>Completa los datos de tu vehículo, tu clave y tus documentos. Son tres pasos cortos.</p>
        <Link href={`/mi-espacio/conductor/${tag.id}`} className={buttonClasses("cta", "md", "mt-6")}>
          Completar mis datos
        </Link>
      </Message>
    );
  }
  const vehiculo = await leerVehiculoAbierto(supabase, veh.id);
  if (!vehiculo) return <Unavailable />;

  return (
    <div className="overflow-hidden rounded-[2rem] border border-border bg-surface/80 backdrop-blur">
      <div className="px-5 pt-6 sm:px-6">
        <Notice tone="ok">
          Se abrió sin clave porque es tu tarjeta y entraste a tu espacio en este celular. Cualquier otra persona tiene que
          escribir la clave.{" "}
          <Link href={`/c/${slug}?visita=1`} className="font-semibold underline underline-offset-4">
            Ver como otra persona
          </Link>
        </Notice>
      </div>
      <VehicleDocsView data={vehiculo} />
      <p className="px-5 pb-8 text-center text-xs text-text-muted sm:px-6">
        Por seguridad, los enlaces duran {MINUTOS_ENLACE} minutos. Si uno ya no abre, recarga la página.
      </p>
    </div>
  );
}

/**
 * Recuerdos. Según lo que eligió su dueña: solo ella, con clave o cualquiera con la tarjeta.
 * Si vence su plazo, deja de verse. La dueña con sesión lo ve siempre (salvo ?visita=1).
 */
async function RecuerdoContent({ slug, comoVisita }: { slug: string; comoVisita: boolean }) {
  // 1. ¿Es la dueña? (RLS: solo encuentra la tarjeta si es suya)
  let otraCuenta = false;
  if (!comoVisita) {
    const user = await getCurrentUser();
    if (user) {
      otraCuenta = true;
      const supabase = await createClient();
      const { data: tag } = await supabase.from("tags").select("id").eq("slug", slug).eq("owner_id", user.id).maybeSingle();
      if (tag) {
        const { data: mem } = await supabase.from("memories").select("id, vence_at").eq("tag_id", tag.id).maybeSingle();
        if (!mem) {
          return (
            <Message icon={<Sparkles className="h-6 w-6" />} title="Tu recuerdo todavía está vacío">
              <p>Ponle un nombre y sube tus fotos, audios o chats. Tú decides quién lo ve.</p>
              <Link href={`/mi-espacio/recuerdo/${tag.id}`} className={buttonClasses("cta", "md", "mt-6")}>
                Completar mi recuerdo
              </Link>
            </Message>
          );
        }
        const recuerdo = await leerRecuerdoAbierto(supabase, mem.id);
        if (!recuerdo) return <Unavailable />;
        const plazo = estadoPlazo(mem.vence_at);
        return (
          <RecuerdoCaja>
            <div className="px-5 pt-6 sm:px-6">
              <Notice tone={plazo?.estado === "vencido" ? "error" : "ok"}>
                {plazo?.estado === "vencido"
                  ? "Su plazo venció: nadie más puede verlo. Renuévalo o descarga una copia desde tu espacio."
                  : "Lo ves porque es tu recuerdo y entraste a tu espacio en este celular."}{" "}
                <Link href={`/c/${slug}?visita=1`} className="font-semibold underline underline-offset-4">
                  Ver como otra persona
                </Link>
              </Notice>
            </div>
            <MemoryView data={recuerdo} />
          </RecuerdoCaja>
        );
      }
    }
  }

  // 2. Cualquier otra persona: se lee con el cliente del servidor, solo lo justo.
  let mem: { id: string; visibilidad: string; vence_at: string | null } | null = null;
  let publico: RecuerdoAbierto | null = null;
  let fallo = false;
  try {
    const admin = createAdminClient();
    const { data: tag } = await admin.from("tags").select("id").eq("slug", slug).maybeSingle();
    if (tag) {
      const { data } = await admin.from("memories").select("id, visibilidad, vence_at").eq("tag_id", tag.id).maybeSingle();
      mem = data;
    }
    if (mem && mem.visibilidad === "publica" && estadoPlazo(mem.vence_at)?.estado !== "vencido") {
      publico = await leerRecuerdoAbierto(admin, mem.id);
      if (!publico) fallo = true;
    }
  } catch (e) {
    console.error("[c] recuerdo", e instanceof Error ? e.message : "error");
    fallo = true;
  }
  if (fallo) return <Unavailable />;

  if (!mem) {
    return (
      <Message icon={<Clock className="h-6 w-6" />} title="Aún no hay nada que mostrar">
        Su dueño todavía está guardando sus recuerdos. Vuelve a intentarlo más tarde.
      </Message>
    );
  }
  if (estadoPlazo(mem.vence_at)?.estado === "vencido") {
    return (
      <Message icon={<EyeOff className="h-6 w-6" />} title="Este recuerdo ya no está disponible">
        Terminó el plazo en que se mostraba. Si es tuyo, entra a tu espacio para renovarlo o descargar una copia.
      </Message>
    );
  }
  if (mem.visibilidad === "privada") {
    return (
      <>
        {otraCuenta && <OtraCuenta suelta />}
        <Message icon={<Lock className="h-6 w-6" />} title="Este recuerdo es privado">
          Su dueño eligió guardarlo solo para sí. Si es tuyo, entra a tu espacio para verlo.
        </Message>
      </>
    );
  }
  if (publico) {
    return (
      <RecuerdoCaja>
        <MemoryView data={publico} />
      </RecuerdoCaja>
    );
  }
  return (
    <RecuerdoCaja>
      {otraCuenta && <OtraCuenta />}
      <RecuerdoGate slug={slug} action={abrirRecuerdo} minutos={MINUTOS_ENLACE_RECUERDO} />
    </RecuerdoCaja>
  );
}

/**
 * Quien abre la tarjeta tiene la sesión abierta, pero con una cuenta que no
 * es la dueña (por ejemplo, otra cuenta de Google del mismo celular). Le
 * explica por qué se pide la clave. No muestra a quién pertenece la tarjeta.
 */
function OtraCuenta({ suelta = false }: { suelta?: boolean }) {
  return (
    <div className={suelta ? "mb-4" : "px-5 pt-6 sm:px-6"}>
      <Notice>
        Entraste a {brand.name} con una cuenta que no es la dueña de esta tarjeta. Si es tuya, sal de tu espacio y vuelve a
        entrar con la cuenta con que la dejaste lista: así se abre sin clave.{" "}
        <Link href="/mi-espacio" className="font-semibold underline underline-offset-4">
          Ir a mi espacio
        </Link>
      </Notice>
    </div>
  );
}

function RecuerdoCaja({ children }: { children: ReactNode }) {
  return <div className="overflow-hidden rounded-[2rem] border border-border bg-surface/80 backdrop-blur">{children}</div>;
}

/** Contactos con nombre y teléfono válidos (defensa extra). */
function sanitizeContactos(value: unknown): PetData["contactos"] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (c): c is PetData["contactos"][number] =>
        typeof c === "object" &&
        c !== null &&
        typeof c.nombre === "string" &&
        typeof c.telefono === "string" &&
        /^\+?[0-9 ]{8,16}$/.test(c.telefono),
    )
    .slice(0, 5);
}

/** Solo muestra redes conocidas con enlace https (defensa extra). */
function sanitizeRedes(value: unknown): SocialLink[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (r): r is SocialLink =>
        typeof r === "object" &&
        r !== null &&
        typeof r.red === "string" &&
        typeof r.url === "string" &&
        Boolean(getNetwork(r.red)) &&
        r.url.startsWith("https://"),
    )
    .slice(0, 10);
}

function Message({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <section className="mt-10 rounded-[2rem] border border-border bg-surface/80 px-6 py-10 text-center backdrop-blur">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-surface-2 text-acc" aria-hidden="true">
        {icon}
      </div>
      <h1 className="mt-5 font-display text-2xl font-bold">{title}</h1>
      <div className="mt-3 text-text-muted">{children}</div>
    </section>
  );
}

function Unavailable() {
  return (
    <Message icon={<Clock className="h-6 w-6" />} title="No pudimos abrir esta página">
      Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento.
    </Message>
  );
}

function CardSkeleton() {
  return (
    <div className="mt-4 rounded-[2rem] border border-border bg-surface/60 px-6 pt-10 pb-8" aria-hidden="true">
      <div className="mx-auto h-24 w-24 rounded-full bg-surface-2" />
      <div className="mx-auto mt-4 h-6 w-40 rounded bg-surface-2" />
      <div className="mx-auto mt-2 h-4 w-28 rounded bg-surface-2" />
      <div className="mt-8 grid grid-cols-2 gap-3">
        <div className="h-11 rounded-xl bg-surface-2" />
        <div className="h-11 rounded-xl bg-surface-2" />
      </div>
    </div>
  );
}
