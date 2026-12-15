"use client";

/* eslint-disable @next/next/no-img-element -- vista previa local de la foto */
import { Camera, PawPrint, Plus, Trash2 } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { PetProfileView } from "@/components/profile/PetProfileView";
import { buttonClasses } from "@/components/ui/Button";
import { Field, inputClasses, Notice } from "@/components/ui/Field";
import { brand } from "@/config/brand";
import { especieLabel, especies, type PetData, type PetFormValues } from "@/lib/mascota";
import { normalizePhone } from "@/lib/phone";
import { MAX_CONTACTOS } from "@/lib/sos";
import { achicarFotoDelInput } from "@/lib/achicar-foto";
import { guardarMascota, type PetFormState } from "./actions";

type Props = {
  tagId: string;
  slug: string;
  initial: PetFormValues;
  fotoUrl: string | null;
  /** Base pública de las fotos (…/storage/v1/object/public/avatars), para mostrar la recién guardada. */
  fotoBase: string | null;
  isNew: boolean;
};

export function PetForm({ tagId, slug, initial, fotoUrl, fotoBase, isNew }: Props) {
  const [state, action, pending] = useActionState<PetFormState, FormData>(guardarMascota, { values: initial });
  const [v, setV] = useState<PetFormValues>(initial);
  const [preview, setPreview] = useState<string | null>(null);
  const [quitarFoto, setQuitarFoto] = useState(false);
  const [achicando, setAchicando] = useState(false);
  const [fotoError, setFotoError] = useState<string | null>(null);

  // Al responder el servidor, el formulario toma los valores que devolvió.
  const [seenState, setSeenState] = useState(state);
  if (seenState !== state) {
    setSeenState(state);
    if (state.values) setV(state.values);
    if (state.ok) {
      setPreview(null);
      setQuitarFoto(false);
    }
  }

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const savedFoto =
    state.fotoPath !== undefined ? (state.fotoPath && fotoBase ? `${fotoBase}/${state.fotoPath}` : null) : fotoUrl;
  const shownFoto = preview ?? (quitarFoto ? null : savedFoto);

  const e = state.errors ?? {};
  const set = <K extends keyof PetFormValues>(k: K, value: PetFormValues[K]) => setV((x) => ({ ...x, [k]: value }));
  const setContacto = (i: number, patch: Partial<PetFormValues["contactos"][number]>) =>
    set("contactos", v.contactos.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  const vistaPrevia: PetData = {
    nombre: v.nombre || undefined,
    especie: v.especie,
    raza: v.raza || undefined,
    color: v.color || undefined,
    sexo: v.sexo || undefined,
    sector: v.sector || undefined,
    cuidados: v.cuidados || undefined,
    salud: v.salud || undefined,
    tiene_microchip: v.tiene_microchip === "si",
    recompensa: v.recompensa,
    fotoUrl: shownFoto,
    contactos: v.contactos
      .filter((c) => c.visible && c.nombre)
      .map((c) => ({ nombre: c.nombre, relacion: c.relacion, telefono: normalizePhone(c.telefono) ?? c.telefono })),
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div>
        {isNew && !state.message && (
          <div className="mb-6">
            <Notice tone="ok">Te damos la bienvenida a {brand.name}. Tu placa ya está conectada. Ahora cuéntanos de tu mascota.</Notice>
          </div>
        )}
        {state.message && (
          <div className="mb-6">
            <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>
          </div>
        )}

        <form action={action} noValidate className="space-y-8">
          <input type="hidden" name="tag_id" value={tagId} />

          <fieldset className="space-y-5">
            <legend className="font-display text-lg font-bold">Tu mascota</legend>

            <div className="flex items-center gap-4">
              {shownFoto ? (
                <img
                  src={shownFoto}
                  alt="Foto de tu mascota"
                  width={80}
                  height={80}
                  className="h-20 w-20 rounded-full border border-border object-cover"
                />
              ) : (
                <div className="grid h-20 w-20 place-items-center rounded-full bg-mascota text-ink" aria-hidden="true">
                  <PawPrint className="h-8 w-8" />
                </div>
              )}
              <div className="space-y-2">
                <label
                  className={buttonClasses(
                    "secondary",
                    "md",
                    "cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-acc",
                  )}
                >
                  <Camera className="h-4 w-4" aria-hidden="true" />
                  {shownFoto ? "Cambiar foto" : "Subir foto"}
                  <input
                    type="file"
                    name="foto"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    aria-describedby={fotoError || e.foto ? "foto-error" : "foto-ayuda"}
                    onChange={async (ev) => {
                      const input = ev.currentTarget;
                      const habia = Boolean(input.files?.length);
                      setFotoError(null);
                      setAchicando(true);
                      const f = await achicarFotoDelInput(input);
                      setAchicando(false);
                      if (!f && habia) {
                        setFotoError("No pudimos usar esa foto. Prueba con otra en JPG, PNG o WebP.");
                      }
                      setPreview(f ? URL.createObjectURL(f) : null);
                      if (f) setQuitarFoto(false);
                    }}
                  />
                </label>
                {(savedFoto || preview) && (
                  <label className="flex items-center gap-2 text-sm text-text-muted">
                    <input
                      type="checkbox"
                      name="quitar_foto"
                      checked={quitarFoto}
                      onChange={(ev) => {
                        setQuitarFoto(ev.target.checked);
                        if (ev.target.checked) setPreview(null);
                      }}
                      className="h-4 w-4 accent-[var(--acc)]"
                    />
                    Quitar foto
                  </label>
                )}
                <p id="foto-ayuda" className="text-sm text-text-muted">
                  Una foto clara ayuda a reconocerla. Puedes subirla directo desde tu celular: la achicamos por ti.
                </p>
                {(fotoError || e.foto) && (
                  <p id="foto-error" className="text-sm font-medium text-danger-text">
                    {fotoError ?? e.foto}
                  </p>
                )}
              </div>
            </div>

            <Field
              id="nombre"
              name="nombre"
              label="Nombre"
              value={v.nombre}
              onChange={(ev) => set("nombre", ev.target.value)}
              error={e.nombre}
              maxLength={40}
              autoComplete="off"
              required
            />

            <div>
              <p className="text-sm font-semibold" id="especie-label">
                Es un…
              </p>
              <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-labelledby="especie-label">
                {especies.map((k) => (
                  <label
                    key={k}
                    className="flex cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-border px-4 py-2.5 text-sm has-[:checked]:border-text has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-acc"
                  >
                    <input
                      type="radio"
                      name="especie"
                      value={k}
                      checked={v.especie === k}
                      onChange={() => set("especie", k)}
                      className="h-4 w-4 accent-[var(--acc)]"
                    />
                    {especieLabel[k]}
                  </label>
                ))}
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                id="raza"
                name="raza"
                label="Raza"
                hint="Opcional. Por ejemplo: Quiltro, Poodle."
                value={v.raza}
                onChange={(ev) => set("raza", ev.target.value)}
                error={e.raza}
                maxLength={60}
                autoComplete="off"
              />
              <div>
                <label htmlFor="sexo" className="block text-sm font-semibold">
                  Sexo
                </label>
                <select
                  id="sexo"
                  name="sexo"
                  value={v.sexo}
                  onChange={(ev) => set("sexo", ev.target.value as PetFormValues["sexo"])}
                  className={`${inputClasses} mt-2 h-12`}
                >
                  <option value="">Prefiero no indicarlo</option>
                  <option value="macho">Macho</option>
                  <option value="hembra">Hembra</option>
                </select>
              </div>
            </div>

            <Field
              id="color"
              name="color"
              label="Cómo es"
              hint="Color y señas para reconocerla. Por ejemplo: café con una mancha blanca en el pecho."
              value={v.color}
              onChange={(ev) => set("color", ev.target.value)}
              error={e.color}
              maxLength={80}
              autoComplete="off"
            />
            <Field
              id="sector"
              name="sector"
              label="Comuna o sector donde vive"
              hint="Opcional. Nunca escribas tu dirección: quien la encuentre te llamará."
              value={v.sector}
              onChange={(ev) => set("sector", ev.target.value)}
              error={e.sector}
              maxLength={60}
              autoComplete="off"
            />
          </fieldset>

          <fieldset className="space-y-5">
            <legend className="font-display text-lg font-bold">Cómo cuidarla</legend>
            <Field
              id="cuidados"
              label="Ten en cuenta"
              hint="Opcional. Por ejemplo: es asustadizo, no lo persigas; no le des comida."
              error={e.cuidados}
            >
              <textarea
                id="cuidados"
                name="cuidados"
                rows={2}
                value={v.cuidados}
                onChange={(ev) => set("cuidados", ev.target.value)}
                maxLength={400}
                aria-describedby="cuidados-ayuda"
                className={`${inputClasses} py-3`}
              />
            </Field>
            <Field
              id="salud"
              label="Su salud"
              hint="Opcional. Por ejemplo: toma un remedio a diario, es alérgico al pollo."
              error={e.salud}
            >
              <textarea
                id="salud"
                name="salud"
                rows={2}
                value={v.salud}
                onChange={(ev) => set("salud", ev.target.value)}
                maxLength={400}
                aria-describedby="salud-ayuda"
                className={`${inputClasses} py-3`}
              />
            </Field>
            <div>
              <label htmlFor="tiene_microchip" className="block text-sm font-semibold">
                ¿Tiene microchip?
              </label>
              <select
                id="tiene_microchip"
                name="tiene_microchip"
                value={v.tiene_microchip}
                onChange={(ev) => set("tiene_microchip", ev.target.value as PetFormValues["tiene_microchip"])}
                aria-describedby="chip-ayuda"
                className={`${inputClasses} mt-2 h-12`}
              >
                <option value="">Prefiero no indicarlo</option>
                <option value="si">Sí</option>
                <option value="no">No</option>
              </select>
              <p id="chip-ayuda" className="mt-2 text-sm text-text-muted">
                Solo mostramos si tiene, nunca el número.
              </p>
            </div>
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                name="recompensa"
                checked={v.recompensa}
                onChange={(ev) => set("recompensa", ev.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--acc)]"
              />
              <span>
                <span className="font-semibold">Ofrezco una recompensa</span>
                <span className="block text-sm text-text-muted">Se muestra “Mi familia ofrece una recompensa”, sin monto.</span>
              </span>
            </label>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-lg font-bold">A quién avisar</legend>
            <p className="text-sm text-text-muted">
              Quien la encuentre verá un botón para llamar y otro para escribir por WhatsApp. Hasta {MAX_CONTACTOS} contactos.
            </p>
            {e.contactos && <p className="text-sm font-medium text-danger-text">{e.contactos}</p>}
            <ol className="space-y-3">
              {v.contactos.map((c, i) => (
                <li key={i} className="rounded-2xl border border-border p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Contacto {i + 1}</p>
                    <button
                      type="button"
                      onClick={() => set("contactos", v.contactos.filter((_, j) => j !== i))}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm text-text-muted hover:text-text"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" /> Quitar <span className="sr-only">contacto {i + 1}</span>
                    </button>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Field
                      id={`contacto_${i}_nombre`}
                      name={`contacto_${i}_nombre`}
                      label="Nombre"
                      value={c.nombre}
                      onChange={(ev) => setContacto(i, { nombre: ev.target.value })}
                      maxLength={80}
                      autoComplete="off"
                    />
                    <Field
                      id={`contacto_${i}_relacion`}
                      name={`contacto_${i}_relacion`}
                      label="Relación"
                      hint="Opcional. Por ejemplo: Dueña."
                      value={c.relacion}
                      onChange={(ev) => setContacto(i, { relacion: ev.target.value })}
                      maxLength={40}
                      autoComplete="off"
                    />
                    <Field
                      id={`contacto_${i}_telefono`}
                      name={`contacto_${i}_telefono`}
                      label="Celular"
                      type="tel"
                      inputMode="tel"
                      placeholder="9 1234 5678"
                      value={c.telefono}
                      onChange={(ev) => setContacto(i, { telefono: ev.target.value })}
                      autoComplete="off"
                      className="sm:col-span-2"
                    />
                  </div>
                  <label className="mt-3 flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      name={`contacto_${i}_visible`}
                      checked={c.visible}
                      onChange={(ev) => setContacto(i, { visible: ev.target.checked })}
                      className="h-4 w-4 accent-[var(--acc)]"
                    />
                    Mostrar este contacto al escanear
                  </label>
                  {e[`contacto_${i}`] && <p className="mt-2 text-sm font-medium text-danger-text">{e[`contacto_${i}`]}</p>}
                </li>
              ))}
            </ol>
            {v.contactos.length < MAX_CONTACTOS && (
              <button
                type="button"
                onClick={() => set("contactos", [...v.contactos, { nombre: "", relacion: "", telefono: "", visible: true }])}
                className={buttonClasses("secondary", "md")}
              >
                <Plus className="h-4 w-4" aria-hidden="true" /> Agregar contacto
              </button>
            )}
          </fieldset>

          <div className="space-y-4 border-t border-border pt-6">
            <label className="flex items-start gap-3">
              <input
                type="checkbox"
                name="publicado"
                checked={v.publicado}
                onChange={(ev) => set("publicado", ev.target.checked)}
                className="mt-1 h-5 w-5 shrink-0 accent-[var(--acc)]"
              />
              <span>
                <span className="font-semibold">Mostrar la placa</span>
                <span className="block text-sm text-text-muted">
                  Si no lo marcas, quien la escanee verá que la placa todavía no está lista.
                </span>
              </span>
            </label>
            <button type="submit" disabled={pending || achicando} className={buttonClasses("cta", "lg", "w-full sm:w-auto")}>
              {pending ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </form>
      </div>

      <aside aria-labelledby="vista-previa" className="lg:sticky lg:top-24 lg:h-fit">
        <h2 id="vista-previa" className="text-sm font-semibold">
          Así la verá quien la encuentre
        </h2>
        <p className="mt-1 text-xs text-text-muted">
          Vista previa. Lo real está en{" "}
          <a href={`/c/${slug}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            su página
          </a>
          {v.publicado ? "" : " (todavía sin mostrar)"}.
        </p>
        <div className="mt-3 overflow-hidden rounded-[1.75rem] border border-border bg-bg" inert>
          <PetProfileView data={vistaPrevia} />
        </div>
      </aside>
    </div>
  );
}
