import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Notice } from "@/components/ui/Field";
import { requireUser } from "@/lib/auth";
import type { CardFormValues } from "@/lib/card-schema";
import { avatarPublicUrl, getSupabasePublicEnv, hasSupabaseEnv } from "@/lib/env";
import { socialInputValue, socialNetworks, type SocialLink } from "@/lib/social";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";
import { CardForm } from "./CardForm";

export const metadata: Metadata = { title: "Tu tarjeta de presentación" };

export default function EditarTarjetaPage(props: PageProps<"/mi-espacio/tarjeta/[id]">) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 pb-16 sm:pt-12">
      <Link href="/mi-espacio" className="inline-flex items-center gap-1.5 rounded-lg text-sm text-text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a tu espacio
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">Tu tarjeta de presentación</h1>
      <p className="mt-2 text-text-muted">
        Completa tus datos como si llenaras una ficha. Tú decides qué se ve: lo que dejes en blanco no aparece.
      </p>
      <div className="mt-8 rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur sm:p-7">
        <Suspense fallback={<div className="h-96 rounded-2xl bg-surface-2" aria-hidden="true" />}>
          <Editor {...props} />
        </Suspense>
      </div>
    </div>
  );
}

async function Editor({ params, searchParams }: PageProps<"/mi-espacio/tarjeta/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();
  if (!hasSupabaseEnv()) {
    return <Notice>Tu espacio todavía no está disponible. Inténtalo de nuevo en un momento.</Notice>;
  }

  const user = await requireUser(`/mi-espacio/tarjeta/${id}`);
  const supabase = await createClient();

  const { data: tag } = await supabase
    .from("tags")
    .select("id, slug, tipo, estado")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();
  if (!tag || tag.tipo !== "presentacion") notFound();

  const { data: card } = await supabase
    .from("card_profiles")
    .select("nombre, cargo, empresa, bio, telefono, whatsapp, email, sitio_web, redes, avatar_path, publicado")
    .eq("tag_id", id)
    .maybeSingle();

  const redes = (Array.isArray(card?.redes) ? card.redes : []) as SocialLink[];
  const initial: CardFormValues = {
    nombre: card?.nombre ?? user.name ?? "",
    cargo: card?.cargo ?? "",
    empresa: card?.empresa ?? "",
    bio: card?.bio ?? "",
    telefono: card?.telefono ?? "",
    whatsapp: card?.whatsapp ?? "",
    email: card?.email ?? (card ? "" : (user.email ?? "")),
    sitio_web: card?.sitio_web ?? "",
    publicado: card?.publicado ?? true,
    redes: Object.fromEntries(
      socialNetworks.map((n) => {
        const r = redes.find((x) => x.red === n.id);
        return [n.id, r ? socialInputValue(n.id, r.url) : ""];
      }),
    ),
  };

  return (
    <>
      {tag.estado === "perdida" && (
        <div className="mb-6">
          <Notice tone="error">
            Esta tarjeta está reportada como perdida: por ahora nadie ve tus datos. Puedes volver a activarla desde tu espacio.
          </Notice>
        </div>
      )}
      <CardForm
        tagId={tag.id}
        slug={tag.slug}
        initial={initial}
        avatarUrl={avatarPublicUrl(card?.avatar_path)}
        avatarBase={`${getSupabasePublicEnv().url}/storage/v1/object/public/avatars`}
        isNew={sp.nueva === "1" && !card}
      />
    </>
  );
}
