import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/Field";
import { requireUser } from "@/lib/auth";
import { hasSupabaseEnv } from "@/lib/env";
import { limpiarComoAyudar, sosCampos, sosPara, type SosCampo, type SosFormValues, type SosPara } from "@/lib/sos";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";
import { BusquedaPanel } from "./BusquedaPanel";
import { SosForm } from "./SosForm";

export const metadata: Metadata = { title: "Tu pulsera SOS" };

export default function EditarSosPage(props: PageProps<"/mi-espacio/sos/[id]">) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:pt-12">
      <Link href="/mi-espacio" className="inline-flex items-center gap-1.5 rounded-lg text-sm text-text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a tu espacio
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">Tu pulsera SOS</h1>
      <p className="mt-2 max-w-2xl text-text-muted">
        Si alguna vez no puedes explicar lo que te pasa, tu pulsera lo hace por ti. Tú eliges qué información se muestra.
      </p>
      <div className="mt-8 rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur sm:p-7">
        <Suspense fallback={<div className="h-96 rounded-2xl bg-surface-2" aria-hidden="true" />}>
          <Editor {...props} />
        </Suspense>
      </div>
    </div>
  );
}

const fecha = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "long" });
const fechaHora = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "long", timeStyle: "short" });

async function Editor({ params, searchParams }: PageProps<"/mi-espacio/sos/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();
  if (!hasSupabaseEnv()) {
    return <Notice>Tu espacio todavía no está disponible. Inténtalo de nuevo en un momento.</Notice>;
  }

  const user = await requireUser(`/mi-espacio/sos/${id}`);
  const supabase = await createClient();

  const { data: tag } = await supabase
    .from("tags")
    .select("id, slug, tipo, estado")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!tag || tag.tipo !== "sos") notFound();

  const { data: perfil } = await supabase
    .from("sos_profiles")
    .select(
      "id, nombre, fecha_nacimiento, grupo_sanguineo, alergias, condiciones_medicas, medicamentos, prevision_salud, notas, como_ayudar, como_ayudar_texto, campos_visibles, publicado, consentimiento_at, para, buscando_desde",
    )
    .eq("tag_id", id)
    .maybeSingle();

  const { data: contactos } = perfil
    ? await supabase
        .from("sos_contacts")
        .select("nombre, relacion, telefono, visible")
        .eq("sos_profile_id", perfil.id)
        .order("orden")
    : { data: [] };

  const visibles = Array.isArray(perfil?.campos_visibles)
    ? (perfil.campos_visibles as string[]).filter((c): c is SosCampo => (sosCampos as readonly string[]).includes(c))
    : (["nombre"] as SosCampo[]);

  const initial: SosFormValues = {
    nombre: perfil?.nombre ?? "",
    fecha_nacimiento: perfil?.fecha_nacimiento ?? "",
    grupo_sanguineo: perfil?.grupo_sanguineo ?? "",
    alergias: perfil?.alergias ?? "",
    condiciones_medicas: perfil?.condiciones_medicas ?? "",
    medicamentos: perfil?.medicamentos ?? "",
    prevision_salud: perfil?.prevision_salud ?? "",
    notas: perfil?.notas ?? "",
    como_ayudar: limpiarComoAyudar(perfil?.como_ayudar),
    como_ayudar_texto: perfil?.como_ayudar_texto ?? "",
    campos_visibles: visibles,
    publicado: perfil?.publicado ?? false,
    para: (sosPara as readonly string[]).includes(perfil?.para ?? "") ? (perfil!.para as SosPara) : "propia",
    consiento: false,
    contactos: (contactos ?? []).map((c) => ({
      nombre: c.nombre,
      relacion: c.relacion ?? "",
      telefono: c.telefono,
      visible: c.visible,
    })),
  };
  if (initial.contactos.length === 0) initial.contactos.push({ nombre: "", relacion: "", telefono: "", visible: true });

  return (
    <>
      {tag.estado === "perdida" && (
        <div className="mb-6">
          <Notice tone="error">
            Esta pulsera está reportada como perdida: por ahora nadie ve sus datos. Puedes volver a activarla desde tu espacio.
          </Notice>
        </div>
      )}
      {tag.estado === "activa" && perfil && (
        <BusquedaPanel
          tagId={tag.id}
          publicado={perfil.publicado}
          buscandoDesde={perfil.buscando_desde ? fechaHora.format(new Date(perfil.buscando_desde)) : null}
        />
      )}
      <SosForm
        tagId={tag.id}
        slug={tag.slug}
        initial={initial}
        consentido={Boolean(perfil?.consentimiento_at)}
        consentidoEl={perfil?.consentimiento_at ? fecha.format(new Date(perfil.consentimiento_at)) : null}
        isNew={sp.nueva === "1" && !perfil}
      />
    </>
  );
}
