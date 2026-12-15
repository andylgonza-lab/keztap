import { ArrowLeft, ExternalLink, IdCard, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Notice } from "@/components/ui/Field";
import { requireUser } from "@/lib/auth";
import { docTipos, LICENCIA_DIGITAL_URL, type DocTipo, type VehiculoValues } from "@/lib/conductor";
import { hasSupabaseEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/tags";
import { ClaveForm } from "./ClaveForm";
import { DocumentoSlot, type DocActual } from "./DocumentoSlot";
import { VehiculoForm } from "./VehiculoForm";

export const metadata: Metadata = { title: "Tu tarjeta de conductor" };

export default function EditarConductorPage(props: PageProps<"/mi-espacio/conductor/[id]">) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-8 pb-16 sm:pt-12">
      <Link href="/mi-espacio" className="inline-flex items-center gap-1.5 rounded-lg text-sm text-text-muted hover:text-text">
        <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Volver a tu espacio
      </Link>
      <h1 className="mt-4 font-display text-3xl font-bold tracking-tight">Tu tarjeta de conductor</h1>
      <p className="mt-2 max-w-2xl text-text-muted">
        Ten a mano los papeles de tu auto, sin revolver la guantera. Se abren solo con tu clave: sin ella, quien acerque
        el celular no ve nada.
      </p>
      <Suspense fallback={<div className="mt-8 h-96 rounded-[1.75rem] bg-surface-2" aria-hidden="true" />}>
        <Editor {...props} />
      </Suspense>
    </div>
  );
}

async function Editor({ params, searchParams }: PageProps<"/mi-espacio/conductor/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  if (!UUID_PATTERN.test(id)) notFound();
  if (!hasSupabaseEnv()) {
    return (
      <div className="mt-8">
        <Notice>Tu espacio todavía no está disponible. Inténtalo de nuevo en un momento.</Notice>
      </div>
    );
  }

  const user = await requireUser(`/mi-espacio/conductor/${id}`);
  const supabase = await createClient();

  const { data: tag } = await supabase.from("tags").select("id, slug, tipo, estado").eq("id", id).eq("owner_id", user.id).maybeSingle();
  if (!tag || tag.tipo !== "conductor") notFound();

  // Columnas explícitas: pin_hash nunca es legible (ver 0007).
  const { data: veh } = await supabase
    .from("vehicles")
    .select("id, patente, marca, modelo, anio, color, tiene_pin")
    .eq("tag_id", id)
    .maybeSingle();

  const { data: docs } = veh
    ? await supabase
        .from("vehicle_documents")
        .select("tipo, nombre_archivo, mime_type, fecha_vencimiento, storage_path")
        .eq("vehicle_id", veh.id)
    : { data: [] };

  // Enlaces firmados para que veas tus propios documentos (expiran en 10 minutos).
  const rutas = (docs ?? []).map((d) => d.storage_path as string);
  const { data: firmadas } = rutas.length
    ? await supabase.storage.from("vehicle-documents").createSignedUrls(rutas, 600)
    : { data: [] };
  const urlPorRuta = new Map((firmadas ?? []).filter((f) => !f.error).map((f) => [f.path, f.signedUrl]));

  const actuales = new Map<DocTipo, DocActual>(
    (docs ?? []).map((d) => [
      d.tipo as DocTipo,
      {
        nombre: d.nombre_archivo,
        vencimiento: d.fecha_vencimiento,
        url: urlPorRuta.get(d.storage_path) ?? null,
        esPdf: d.mime_type === "application/pdf",
      },
    ]),
  );

  const initial: VehiculoValues = {
    patente: veh?.patente ?? "",
    marca: veh?.marca ?? "",
    modelo: veh?.modelo ?? "",
    anio: veh?.anio ? String(veh.anio) : "",
    color: veh?.color ?? "",
  };
  const faltaClave = Boolean(veh && !veh.tiene_pin);

  return (
    <div className="mt-8 space-y-6">
      {tag.estado === "perdida" && (
        <Notice tone="error">
          Esta tarjeta está reportada como perdida: por ahora nadie puede abrir tus documentos, ni con la clave. Puedes
          volver a activarla desde tu espacio.
        </Notice>
      )}
      {sp.nueva === "1" && !veh && (
        <Notice tone="ok">Te damos la bienvenida. Tu tarjeta ya está conectada. Son tres pasos cortos.</Notice>
      )}

      <Paso n={1} titulo="Tu vehículo" listo={Boolean(veh)}>
        <VehiculoForm tagId={tag.id} initial={initial} nuevo={!veh} />
      </Paso>

      <Paso
        n={2}
        titulo="Tu clave"
        listo={Boolean(veh?.tiene_pin)}
        bloqueado={!veh ? "Primero guarda los datos de tu vehículo." : undefined}
      >
        <p className="mb-5 text-sm text-text-muted">
          Es la que escribirás para abrir tus documentos. La guardamos cifrada: nadie puede verla, ni nosotros. Si la
          olvidas, aquí mismo creas una nueva. Después de 5 intentos fallidos, la tarjeta se bloquea 15 minutos.
        </p>
        <p className="mb-5 text-sm text-text-muted">
          <strong className="font-semibold text-text">En un control:</strong> si entraste a tu espacio en tu celular, tu
          tarjeta se abre ahí sin pedir la clave. Así no tienes que escribirla delante de nadie.
        </p>
        {veh && <ClaveForm tagId={tag.id} tieneClave={veh.tiene_pin} />}
      </Paso>

      <Paso
        n={3}
        titulo="Tus documentos"
        listo={actuales.size > 0}
        bloqueado={!veh ? "Primero guarda los datos de tu vehículo." : undefined}
      >
        {faltaClave && (
          <div className="mb-5">
            <Notice>Crea tu clave en el paso 2: sin ella, nadie podrá abrir tus documentos, ni tú.</Notice>
          </div>
        )}
        <p className="mb-5 text-sm text-text-muted">
          Sube el PDF oficial que te llegó al correo: así su código QR se ve nítido. Si solo tienes el papel, una foto
          clara también sirve. Te avisamos en tu espacio cuando algo esté por vencer.
        </p>
        {veh && (
          <ul className="space-y-4">
            {docTipos.map((tipo) => (
              <DocumentoSlot
                key={tipo}
                tagId={tag.id}
                userId={user.id}
                vehicleId={veh.id}
                tipo={tipo}
                actual={actuales.get(tipo) ?? null}
              />
            ))}
          </ul>
        )}
        <div className="mt-5 rounded-2xl border border-border bg-surface p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold">
            <IdCard className="h-4 w-4" aria-hidden="true" /> ¿Y la licencia de conducir?
          </p>
          <p className="mt-1 text-text-muted">
            No la guardamos: una foto de la licencia no vale en un control. La licencia digital oficial se usa desde la app
            Licencia Digital de Conaset, con tu Clave Única. Tu tarjeta mostrará un enlace a ella.
          </p>
          <a
            href={LICENCIA_DIGITAL_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 rounded font-semibold underline underline-offset-4"
          >
            Conocer Licencia Digital <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="sr-only">(se abre en una pestaña nueva)</span>
          </a>
        </div>
      </Paso>

      <p className="flex items-start gap-2 text-sm text-text-muted">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
        Tus documentos se guardan en un lugar privado. Solo se abren con tu clave y cada enlace dura 5 minutos. Recuerda
        que en un control siguen valiendo los originales que exige la ley.
      </p>
    </div>
  );
}

function Paso({
  n,
  titulo,
  listo,
  bloqueado,
  children,
}: {
  n: number;
  titulo: string;
  listo: boolean;
  bloqueado?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`paso-${n}`}
      className="rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur sm:p-7"
    >
      <div className="mb-5 flex items-center gap-3">
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-bold ${listo ? "bg-conductor text-ink" : "bg-surface-2"}`}
          aria-hidden="true"
        >
          {listo ? "✓" : n}
        </span>
        <h2 id={`paso-${n}`} className="font-display text-xl font-bold">
          {titulo}
          {listo && <span className="sr-only"> (listo)</span>}
        </h2>
      </div>
      {bloqueado ? <p className="text-sm text-text-muted">{bloqueado}</p> : children}
    </section>
  );
}
