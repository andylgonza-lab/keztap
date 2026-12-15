import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/Field";
import { requireUser } from "@/lib/auth";
import { avatarPublicUrl, getSupabasePublicEnv, hasSupabaseEnv } from "@/lib/env";
import { especies, sexos, type Especie, type PetFormValues, type Sexo } from "@/lib/mascota";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";
import { BusquedaPanel } from "../../sos/[id]/BusquedaPanel";
import { PetForm } from "./PetForm";

export const metadata: Metadata = { title: "La placa de tu mascota" };

export default function EditarMascotaPage(props: PageProps<"/mi-espacio/mascota/[id]">) {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 pt-8 pb-16 sm:pt-12">
      <Link href="/mi-espacio" className="inline-flex items-center gap-1.5 rounded-lg text-sm text-text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a tu espacio
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">La placa de tu mascota</h1>
      <p className="mt-2 max-w-2xl text-text-muted">
        Si se pierde, quien la encuentre sabrá cómo se llama, cómo tratarla y a quién avisar para que vuelva a casa.
      </p>
      <div className="mt-8 rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur sm:p-7">
        <Suspense fallback={<div className="h-96 rounded-2xl bg-surface-2" aria-hidden="true" />}>
          <Editor {...props} />
        </Suspense>
      </div>
    </div>
  );
}

const fechaHora = new Intl.DateTimeFormat("es-CL", { timeZone: "America/Santiago", dateStyle: "long", timeStyle: "short" });

async function Editor({ params, searchParams }: PageProps<"/mi-espacio/mascota/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();
  if (!hasSupabaseEnv()) {
    return <Notice>Tu espacio todavía no está disponible. Inténtalo de nuevo en un momento.</Notice>;
  }

  const user = await requireUser(`/mi-espacio/mascota/${id}`);
  const supabase = await createClient();

  const { data: tag } = await supabase.from("tags").select("id, slug, tipo, estado").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!tag || tag.tipo !== "mascota") notFound();

  const { data: perfil } = await supabase
    .from("pet_profiles")
    .select(
      "id, nombre, especie, raza, color, sexo, sector, cuidados, salud, tiene_microchip, recompensa, foto_path, publicado, buscando_desde",
    )
    .eq("tag_id", id)
    .maybeSingle();

  const { data: contactos } = perfil
    ? await supabase.from("pet_contacts").select("nombre, relacion, telefono, visible").eq("pet_profile_id", perfil.id).order("orden")
    : { data: [] };

  const initial: PetFormValues = {
    nombre: perfil?.nombre ?? "",
    especie: (especies as readonly string[]).includes(perfil?.especie ?? "") ? (perfil!.especie as Especie) : "perro",
    raza: perfil?.raza ?? "",
    color: perfil?.color ?? "",
    sexo: (sexos as readonly string[]).includes(perfil?.sexo ?? "") ? (perfil!.sexo as Sexo) : "",
    sector: perfil?.sector ?? "",
    cuidados: perfil?.cuidados ?? "",
    salud: perfil?.salud ?? "",
    tiene_microchip: perfil?.tiene_microchip === true ? "si" : perfil?.tiene_microchip === false ? "no" : "",
    recompensa: perfil?.recompensa ?? false,
    publicado: perfil?.publicado ?? false,
    contactos: (contactos ?? []).map((c) => ({ nombre: c.nombre, relacion: c.relacion ?? "", telefono: c.telefono, visible: c.visible })),
  };
  if (initial.contactos.length === 0) initial.contactos.push({ nombre: "", relacion: "", telefono: "", visible: true });

  return (
    <>
      {tag.estado === "perdida" && (
        <div className="mb-6">
          <Notice tone="error">
            Esta placa está reportada como perdida: por ahora nadie ve sus datos. Puedes volver a activarla desde tu espacio.
          </Notice>
        </div>
      )}
      {tag.estado === "activa" && perfil && (
        <BusquedaPanel
          tipo="mascota"
          tagId={tag.id}
          publicado={perfil.publicado}
          buscandoDesde={perfil.buscando_desde ? fechaHora.format(new Date(perfil.buscando_desde)) : null}
        />
      )}
      <PetForm
        tagId={tag.id}
        slug={tag.slug}
        initial={initial}
        fotoUrl={avatarPublicUrl(perfil?.foto_path)}
        fotoBase={`${getSupabasePublicEnv().url}/storage/v1/object/public/avatars`}
        isNew={sp.nueva === "1" && !perfil}
      />
    </>
  );
}
