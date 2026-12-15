"use client";

/* eslint-disable @next/next/no-img-element -- vista previa local de la foto */
import { Camera, ExternalLink } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, inputClasses, Notice } from "@/components/ui/Field";
import type { CardFormValues } from "@/lib/card-schema";
import { initials } from "@/lib/card";
import { socialNetworks } from "@/lib/social";
import { achicarFotoDelInput } from "@/lib/achicar-foto";
import { guardarTarjeta, type CardFormState } from "./actions";

type Props = {
  tagId: string;
  slug: string;
  initial: CardFormValues;
  avatarUrl: string | null;
  avatarBase: string | null;
  isNew: boolean;
};

export function CardForm({ tagId, slug, initial, avatarUrl, avatarBase, isNew }: Props) {
  const [state, action, pending] = useActionState<CardFormState, FormData>(guardarTarjeta, {
    values: initial,
  });
  const v = state.values ?? initial;
  const e = state.errors ?? {};
  const statusRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [achicando, setAchicando] = useState(false);
  const [fotoError, setFotoError] = useState<string | null>(null);
  const savedAvatar =
    state.avatarPath !== undefined
      ? state.avatarPath && avatarBase
        ? `${avatarBase}/${state.avatarPath}`
        : null
      : avatarUrl;
  const shownAvatar = preview ?? (removePhoto ? null : savedAvatar);

  // Al guardar con éxito, la foto elegida pasa a ser la guardada.
  const [seenState, setSeenState] = useState(state);
  if (seenState !== state) {
    setSeenState(state);
    if (state.ok) {
      setPreview(null);
      setRemovePhoto(false);
    }
  }

  useEffect(() => {
    if (state.message) statusRef.current?.focus();
  }, [state]);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  return (
    <form action={action} className="space-y-8" noValidate>
      <input type="hidden" name="tag_id" value={tagId} />

      {isNew && !state.message && (
        <Notice tone="ok">
          Te damos la bienvenida. Tu tarjeta ya está conectada: ahora cuéntanos qué mostrar.
        </Notice>
      )}

      <div ref={statusRef} tabIndex={-1} className="outline-none">
        {state.message && <Notice tone={state.ok ? "ok" : "error"}>{state.message}</Notice>}
      </div>

      <fieldset className="space-y-5">
        <legend className="font-display text-lg font-bold">Quién eres</legend>

        <div className="flex items-center gap-4">
          {shownAvatar ? (
            <img
              src={shownAvatar}
              alt="Tu foto"
              width={80}
              height={80}
              className="h-20 w-20 rounded-full border border-border object-cover"
            />
          ) : (
            <div
              className="grid h-20 w-20 place-items-center rounded-full bg-hd font-display text-2xl font-bold text-hd-text"
              aria-hidden="true"
            >
              {initials(v.nombre || "Tú")}
            </div>
          )}
          <div className="space-y-2">
            <label className={buttonClasses("secondary", "md", "cursor-pointer focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-acc")}>
              <Camera className="h-4 w-4" aria-hidden="true" />
              {shownAvatar ? "Cambiar foto" : "Subir foto"}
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
                  if (f) setRemovePhoto(false);
                }}
              />
            </label>
            {(savedAvatar || preview) && (
              <label className="flex items-center gap-2 text-sm text-text-muted">
                <input
                  type="checkbox"
                  name="quitar_foto"
                  checked={removePhoto}
                  onChange={(ev) => {
                    setRemovePhoto(ev.target.checked);
                    if (ev.target.checked) setPreview(null);
                  }}
                  className="h-4 w-4 accent-[var(--acc)]"
                />
                Quitar foto
              </label>
            )}
            <p id="foto-ayuda" className="text-sm text-text-muted">
              Opcional. Puedes subirla directo desde tu celular: la achicamos por ti.
            </p>
            {(fotoError || e.foto) && (
              <p id="foto-error" className="text-sm font-medium text-danger-text">
                {fotoError ?? e.foto}
              </p>
            )}
          </div>
        </div>

        <Field id="nombre" name="nombre" label="Tu nombre" defaultValue={v.nombre} error={e.nombre} required maxLength={80} autoComplete="name" />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="cargo" name="cargo" label="A qué te dedicas" placeholder="Ej.: Arquitecta" defaultValue={v.cargo} error={e.cargo} maxLength={80} autoComplete="organization-title" />
          <Field id="empresa" name="empresa" label="Empresa o emprendimiento" defaultValue={v.empresa} error={e.empresa} maxLength={80} autoComplete="organization" />
        </div>
        <Field id="bio" label="Una frase sobre ti" hint="Opcional. Hasta 300 letras." error={e.bio}>
          <textarea
            id="bio"
            name="bio"
            defaultValue={v.bio}
            maxLength={300}
            rows={3}
            className={`${inputClasses} py-3`}
          />
        </Field>
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-display text-lg font-bold">Cómo contactarte</legend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id="whatsapp" name="whatsapp" label="Tu WhatsApp" placeholder="9 1234 5678" defaultValue={v.whatsapp} error={e.whatsapp} inputMode="tel" autoComplete="tel" maxLength={30} />
          <Field id="telefono" name="telefono" label="Teléfono para llamarte" hint="Si es el mismo, escríbelo de nuevo." placeholder="9 1234 5678" defaultValue={v.telefono} error={e.telefono} inputMode="tel" autoComplete="tel" maxLength={30} />
        </div>
        <Field id="email-tarjeta" name="email" type="email" label="Correo" defaultValue={v.email} error={e.email} autoComplete="email" maxLength={254} />
        <Field id="sitio_web" name="sitio_web" label="Tu sitio web" placeholder="misitio.cl" defaultValue={v.sitio_web} error={e.sitio_web} inputMode="url" autoCapitalize="none" maxLength={200} />
      </fieldset>

      <fieldset className="space-y-5">
        <legend className="font-display text-lg font-bold">Tus redes</legend>
        <p className="-mt-3 text-sm text-text-muted">Escribe tu usuario (por ejemplo @tunombre) o pega el enlace. Deja en blanco las que no uses.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          {socialNetworks.map((n) => (
            <Field
              key={n.id}
              id={`red_${n.id}`}
              name={`red_${n.id}`}
              label={n.label}
              placeholder="@tunombre"
              defaultValue={v.redes[n.id] ?? ""}
              error={e[`red_${n.id}`]}
              autoCapitalize="none"
              spellCheck={false}
              maxLength={200}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="rounded-2xl border border-border bg-surface p-4">
        <legend className="sr-only">Visibilidad</legend>
        <label className="flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            name="publicado"
            defaultChecked={v.publicado}
            className="mt-0.5 h-5 w-5 shrink-0 accent-[var(--acc)]"
          />
          <span>
            <span className="block font-semibold">Mostrar mi tarjeta</span>
            <span className="block text-sm text-text-muted">
              Si la desmarcas, quien acerque su celular verá un aviso en vez de tus datos.
            </span>
          </span>
        </label>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending || achicando} className={buttonClasses("cta", "lg")}>
          {pending ? "Guardando…" : "Guardar"}
        </button>
        <a href={`/c/${slug}`} target="_blank" rel="noopener noreferrer" className={buttonClasses("ghost", "md")}>
          <ExternalLink className="h-4 w-4" aria-hidden="true" /> Ver mi página
          <span className="sr-only">(se abre en una pestaña nueva)</span>
        </a>
      </div>
    </form>
  );
}
