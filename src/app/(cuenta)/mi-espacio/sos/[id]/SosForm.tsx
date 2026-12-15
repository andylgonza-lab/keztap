"use client";

import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { SosProfileView } from "@/components/profile/SosProfileView";
import { buttonClasses } from "@/components/ui/Button";
import { brand } from "@/config/brand";
import { Field, inputClasses, Notice } from "@/components/ui/Field";
import { normalizePhone } from "@/lib/phone";
import {
  comoAyudarOpciones,
  gruposSanguineos,
  MAX_CONTACTOS,
  sosCampoLabel,
  sosPara,
  sosParaLabel,
  type ComoAyudar,
  type SosCampo,
  type SosData,
  type SosFormValues,
} from "@/lib/sos";
import { textoConsentimientoSos } from "@/lib/sos-consent";
import { guardarSos, retirarConsentimiento, type RetirarState, type SosFormState } from "./actions";

type Props = {
  tagId: string;
  slug: string;
  initial: SosFormValues;
  consentido: boolean;
  consentidoEl: string | null;
  isNew: boolean;
};

const camposSalud = ["grupo_sanguineo", "alergias", "condiciones_medicas", "medicamentos", "prevision_salud", "notas"] as const;

const ayuda: Partial<Record<SosCampo, string>> = {
  alergias: "Por ejemplo: penicilina, mariscos.",
  condiciones_medicas: "Por ejemplo: diabetes, epilepsia, puede desorientarse.",
  medicamentos: "Los que toma a diario.",
  prevision_salud: "Por ejemplo: Fonasa, Isapre Consalud.",
  notas: "Algo más que ayude: “usa audífonos”, “no habla”, “es alérgico a picaduras”.",
};

function edadDesde(fecha: string): number | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) return undefined;
  const [y, m, d] = fecha.split("-").map(Number) as [number, number, number];
  const hoy = new Date();
  let edad = hoy.getFullYear() - y;
  if (hoy.getMonth() + 1 < m || (hoy.getMonth() + 1 === m && hoy.getDate() < d)) edad--;
  return edad >= 0 && edad < 130 ? edad : undefined;
}

export function SosForm({ tagId, slug, initial, consentido: consentidoInicial, consentidoEl, isNew }: Props) {
  const [state, action, pending] = useActionState<SosFormState, FormData>(guardarSos, {
    values: initial,
    consentido: consentidoInicial,
  });
  const [v, setV] = useState<SosFormValues>(initial);

  // Al responder el servidor, el formulario toma los valores que devolvió.
  const [seenState, setSeenState] = useState(state);
  if (seenState !== state) {
    setSeenState(state);
    if (state.values) setV(state.values);
  }

  const consentido = state.consentido === true;
  const e = state.errors ?? {};
  const set = <K extends keyof SosFormValues>(k: K, value: SosFormValues[K]) => setV((x) => ({ ...x, [k]: value }));
  const visible = (c: SosCampo) => v.campos_visibles.includes(c);
  const toggleVisible = (c: SosCampo, on: boolean) =>
    set("campos_visibles", on ? [...new Set([...v.campos_visibles, c])] : v.campos_visibles.filter((x) => x !== c));
  const toggleAyudar = (k: ComoAyudar, on: boolean) =>
    set("como_ayudar", on ? [...new Set([...v.como_ayudar, k])] : v.como_ayudar.filter((x) => x !== k));
  const setContacto = (i: number, patch: Partial<SosFormValues["contactos"][number]>) =>
    set("contactos", v.contactos.map((c, j) => (j === i ? { ...c, ...patch } : c)));

  // Vista previa: exactamente lo que se mostraría con lo marcado.
  const preview: SosData = {
    nombre: visible("nombre") ? v.nombre || undefined : undefined,
    edad: visible("edad") ? edadDesde(v.fecha_nacimiento) : undefined,
    ...Object.fromEntries(camposSalud.filter((k) => visible(k) && v[k]).map((k) => [k, v[k]])),
    ...(v.para === "condicion" && visible("como_ayudar")
      ? { como_ayudar: v.como_ayudar, como_ayudar_texto: v.como_ayudar_texto.trim() || undefined }
      : {}),
    contactos: v.contactos
      .filter((c) => c.visible && c.nombre)
      .map((c) => ({ nombre: c.nombre, relacion: c.relacion, telefono: normalizePhone(c.telefono) ?? c.telefono })),
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
      <div>
        {isNew && !state.message && (
          <div className="mb-6">
            <Notice tone="ok">Te damos la bienvenida a {brand.name}. Tu pulsera ya está conectada. Ahora cuéntanos qué mostrar.</Notice>
          </div>
        )}
        {state.message && (
          <div className="mb-6">
            <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>
          </div>
        )}

        <form action={action} noValidate className="space-y-8">
          <input type="hidden" name="tag_id" value={tagId} />

          <fieldset>
            <legend className="font-display text-lg font-bold">¿Para quién es la pulsera?</legend>
            <div className="mt-3 grid gap-2">
              {sosPara.map((value) => (
                <label
                  key={value}
                  className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-border px-4 py-3 has-[:checked]:border-text has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-acc"
                >
                  <input
                    type="radio"
                    name="para"
                    value={value}
                    checked={v.para === value}
                    onChange={() => set("para", value)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--acc)]"
                  />
                  <span>
                    <span className="block text-sm font-medium">{sosParaLabel[value].titulo}</span>
                    <span className="block text-sm text-text-muted">{sosParaLabel[value].detalle}</span>
                  </span>
                </label>
              ))}
            </div>
            {v.para !== "propia" && <p className="mt-2 text-sm text-text-muted">Completa sus datos, no los tuyos.</p>}
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-lg font-bold">{v.para === "propia" ? "Tus datos" : "Quién la usa"}</legend>
            <Field
              id="nombre"
              name="nombre"
              label="Nombre"
              value={v.nombre}
              onChange={(ev) => set("nombre", ev.target.value)}
              error={e.nombre}
              maxLength={80}
              autoComplete={v.para === "propia" ? "name" : "off"}
              required
            />
            <ShowToggle campo="nombre" checked={visible("nombre")} onChange={toggleVisible} />
            <Field
              id="fecha_nacimiento"
              name="fecha_nacimiento"
              label="Fecha de nacimiento"
              hint="Opcional. Nunca mostramos la fecha: solo la edad, si la marcas."
              type="date"
              value={v.fecha_nacimiento}
              onChange={(ev) => set("fecha_nacimiento", ev.target.value)}
              error={e.fecha_nacimiento}
            />
            <ShowToggle campo="edad" checked={visible("edad")} onChange={toggleVisible} />
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="font-display text-lg font-bold">Datos de salud</legend>
            <p className="text-sm text-text-muted">
              Escribe solo lo que sirva en una emergencia. Lo que dejes en blanco o sin marcar no se muestra.
            </p>

            {consentido ? (
              <Notice tone="ok">
                Nos diste tu autorización{consentidoEl ? ` el ${consentidoEl}` : ""}. Puedes retirarla al final de esta página.
              </Notice>
            ) : (
              <div className={`rounded-2xl border p-4 ${e.consiento ? "border-danger/60 bg-danger/10" : "border-border bg-surface-2/60"}`}>
                <p className="text-sm font-semibold">Antes de guardar datos de salud, necesitamos tu autorización</p>
                <p className="mt-1 text-sm text-text-muted">
                  La ley los protege de forma especial. Por eso te pedimos permiso expreso, y puedes retirarlo cuando quieras.
                </p>
                <label className="mt-3 flex items-start gap-3 text-sm">
                  <input
                    type="checkbox"
                    name="consiento"
                    checked={v.consiento}
                    onChange={(ev) => set("consiento", ev.target.checked)}
                    aria-describedby={e.consiento ? "consiento-error" : undefined}
                    className="mt-1 h-5 w-5 shrink-0 accent-[var(--acc)]"
                  />
                  <span>
                    {textoConsentimientoSos(v.para === "propia" ? "mi" : "otra")}{" "}
                    <Link href="/consentimiento" target="_blank" className="font-semibold underline underline-offset-4">
                      Leer el texto completo
                    </Link>
                  </span>
                </label>
                {e.consiento && (
                  <p id="consiento-error" className="mt-2 text-sm font-medium text-danger-text">
                    {e.consiento}
                  </p>
                )}
              </div>
            )}

            <div>
              <label htmlFor="grupo_sanguineo" className="block text-sm font-semibold">
                Grupo sanguíneo
              </label>
              <select
                id="grupo_sanguineo"
                name="grupo_sanguineo"
                value={v.grupo_sanguineo}
                onChange={(ev) => set("grupo_sanguineo", ev.target.value)}
                className={`${inputClasses} mt-2 h-12`}
              >
                <option value="">Prefiero no indicarlo</option>
                {gruposSanguineos.map((g) => (
                  <option key={g} value={g}>
                    {g === "desconocido" ? "No lo sé" : g}
                  </option>
                ))}
              </select>
            </div>
            <ShowToggle campo="grupo_sanguineo" checked={visible("grupo_sanguineo")} onChange={toggleVisible} />

            {(["alergias", "condiciones_medicas", "medicamentos", "prevision_salud", "notas"] as const).map((k) => (
              <div key={k} className="space-y-2">
                <Field id={k} label={sosCampoLabel[k]} hint={ayuda[k]} error={e[k]}>
                  {k === "prevision_salud" ? (
                    <input
                      id={k}
                      name={k}
                      value={v[k]}
                      onChange={(ev) => set(k, ev.target.value)}
                      maxLength={80}
                      aria-describedby={`${k}-ayuda`}
                      className={`${inputClasses} h-12`}
                    />
                  ) : (
                    <textarea
                      id={k}
                      name={k}
                      rows={2}
                      value={v[k]}
                      onChange={(ev) => set(k, ev.target.value)}
                      maxLength={500}
                      aria-describedby={`${k}-ayuda`}
                      className={`${inputClasses} py-3`}
                    />
                  )}
                </Field>
                <ShowToggle campo={k} checked={visible(k)} onChange={toggleVisible} />
              </div>
            ))}
          </fieldset>

          {v.para === "condicion" && (
            <fieldset className="space-y-4">
              <legend className="font-display text-lg font-bold">Cómo ayudarle</legend>
              <p className="text-sm text-text-muted">
                Marca lo que sirva para que quien le encuentre sepa cómo tratarle mientras llega su familia.
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {(Object.keys(comoAyudarOpciones) as ComoAyudar[]).map((k) => (
                  <label
                    key={k}
                    className="flex cursor-pointer items-start gap-3 rounded-xl border-[1.5px] border-border px-4 py-3 text-sm has-[:checked]:border-text"
                  >
                    <input
                      type="checkbox"
                      name="como_ayudar"
                      value={k}
                      checked={v.como_ayudar.includes(k)}
                      onChange={(ev) => toggleAyudar(k, ev.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--acc)]"
                    />
                    {comoAyudarOpciones[k]}
                  </label>
                ))}
              </div>
              <Field
                id="como_ayudar_texto"
                label="Algo más que deban saber"
                hint="Opcional. Por ejemplo: “le calma que le hablen de su perro”, “responde a su apodo, Tito”."
                error={e.como_ayudar_texto}
              >
                <textarea
                  id="como_ayudar_texto"
                  name="como_ayudar_texto"
                  rows={2}
                  value={v.como_ayudar_texto}
                  onChange={(ev) => set("como_ayudar_texto", ev.target.value)}
                  maxLength={300}
                  aria-describedby="como_ayudar_texto-ayuda"
                  className={`${inputClasses} py-3`}
                />
              </Field>
              <ShowToggle campo="como_ayudar" checked={visible("como_ayudar")} onChange={toggleVisible} />
            </fieldset>
          )}

          <fieldset className="space-y-4">
            <legend className="font-display text-lg font-bold">Contactos de emergencia</legend>
            <p className="text-sm text-text-muted">
              A quién llamar. Quien ayude verá un botón para llamar y otro para escribir por WhatsApp. Hasta {MAX_CONTACTOS} contactos.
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
                      hint="Opcional. Por ejemplo: Hija."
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
                <span className="font-semibold">Mostrar mi pulsera</span>
                <span className="block text-sm text-text-muted">
                  Si no lo marcas, quien la escanee verá solo los números de emergencia (131, 132, 133).
                </span>
              </span>
            </label>
            {/* Cada campo de "mostrar" va en el formulario aunque se controle con estado. */}
            {v.campos_visibles.map((c) => (
              <input key={c} type="hidden" name="campos_visibles" value={c} />
            ))}
            <button type="submit" disabled={pending} className={buttonClasses("cta", "lg", "w-full sm:w-auto")}>
              {pending ? "Guardando…" : "Guardar"}
            </button>
          </div>
        </form>

        {consentido && <RetirarForm tagId={tagId} />}
      </div>

      <aside aria-labelledby="vista-previa" className="lg:sticky lg:top-24 lg:h-fit">
        <h2 id="vista-previa" className="text-sm font-semibold">
          Así la verá quien la escanee
        </h2>
        <p className="mt-1 text-xs text-text-muted">
          Vista previa. Lo real está en{" "}
          <a href={`/c/${slug}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            tu página
          </a>
          {v.publicado ? "" : " (todavía sin mostrar)"}.
        </p>
        <div className="mt-3 overflow-hidden rounded-[1.75rem] border border-border bg-bg" inert>
          <SosProfileView data={preview} />
        </div>
      </aside>
    </div>
  );
}

function ShowToggle({ campo, checked, onChange }: { campo: SosCampo; checked: boolean; onChange: (c: SosCampo, on: boolean) => void }) {
  return (
    <label className="flex w-fit items-center gap-2 rounded-full bg-surface-2/70 px-3 py-1.5 text-sm">
      <input type="checkbox" checked={checked} onChange={(ev) => onChange(campo, ev.target.checked)} className="h-4 w-4 accent-[var(--acc)]" />
      Mostrar {sosCampoLabel[campo].toLowerCase()} al escanear
    </label>
  );
}

function RetirarForm({ tagId }: { tagId: string }) {
  const [state, action, pending] = useActionState<RetirarState, FormData>(retirarConsentimiento, {});
  // Tras retirar, se recarga la página para que el formulario muestre los datos ya borrados.
  useEffect(() => {
    if (state.ok) window.location.reload();
  }, [state.ok]);
  return (
    <form
      action={action}
      className="mt-10 rounded-2xl border border-border p-5"
      onSubmit={(ev) => {
        if (!window.confirm("Se borrarán los datos de salud y la pulsera dejará de mostrarlos. Los contactos se mantienen. ¿Continuar?")) {
          ev.preventDefault();
        }
      }}
    >
      <input type="hidden" name="tag_id" value={tagId} />
      <h2 className="font-semibold">Retirar la autorización</h2>
      <p className="mt-1 text-sm text-text-muted">
        Si la retiras, borramos los datos de salud y la pulsera deja de mostrarlos. Puedes volver a autorizar cuando quieras.
      </p>
      {state.error && <p className="mt-2 text-sm font-medium text-danger-text">{state.error}</p>}
      {state.ok && <p className="mt-2 text-sm">Listo. Borramos los datos de salud.</p>}
      <button type="submit" disabled={pending} className={buttonClasses("secondary", "md", "mt-3")}>
        {pending ? "Un momento…" : "Retirar autorización y borrar datos de salud"}
      </button>
    </form>
  );
}
