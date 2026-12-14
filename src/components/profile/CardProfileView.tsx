/* eslint-disable @next/next/no-img-element -- la foto viene de Supabase Storage y se muestra tal cual */
import { AtSign, Globe, Mail, MessageCircle, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { demoCard } from "@/content/demo";
import { initials, type CardData } from "@/lib/card";
import { formatPhone, phoneDigits } from "@/lib/phone";
import { getNetwork, socialHandle } from "@/lib/social";
import { SaveContactButton } from "./SaveContactButton";

type Props = {
  /** Datos a mostrar. Por defecto, la tarjeta de ejemplo (ficticia). */
  card?: CardData;
  /** compact: versión miniatura dentro del mockup de celular (no interactiva). */
  compact?: boolean;
  /** live: los botones funcionan de verdad (llamar, WhatsApp, correo). */
  live?: boolean;
};

/** Vista de una tarjeta de presentación. */
export function CardProfileView({ card = demoCard, compact = false, live = false }: Props) {
  const c = card;
  const interactive = live && !compact;
  const subtitle = [c.cargo, c.empresa].filter(Boolean).join(" · ");
  const wa = c.whatsapp ? phoneDigits(c.whatsapp) : null;
  const tel = c.telefono ? phoneDigits(c.telefono) : null;
  // En la página real el nombre es el título; en la demo y el mockup, no.
  const Name = interactive ? "h1" : compact ? "p" : "h2";

  return (
    <div className={compact ? "px-4 pt-8 pb-4 text-[11px]" : "px-6 pt-10 pb-8"}>
      <div className="flex flex-col items-center text-center">
        {c.avatarUrl ? (
          <img
            src={c.avatarUrl}
            alt={`Foto de ${c.nombre}`}
            width={96}
            height={96}
            className={`rounded-full border-4 border-bg object-cover shadow-[0_0_0_1px_var(--line)] ${
              compact ? "h-14 w-14" : "h-24 w-24"
            }`}
          />
        ) : (
          <div
            className={`grid place-items-center rounded-full border-4 border-bg bg-hd font-display font-bold text-hd-text shadow-[0_0_0_1px_var(--line)] ${
              compact ? "h-14 w-14 text-lg" : "h-24 w-24 text-3xl"
            }`}
            aria-hidden="true"
          >
            {initials(c.nombre)}
          </div>
        )}
        <Name className={`mt-3 font-display font-bold ${compact ? "text-base" : "text-2xl"}`}>{c.nombre}</Name>
        {subtitle && <p className="text-text-muted">{subtitle}</p>}
        {!compact && c.bio && <p className="mt-3 max-w-xs text-sm text-text-muted">{c.bio}</p>}
      </div>

      {(wa || tel) && (
        <div className={`grid ${wa && tel ? "grid-cols-2" : "grid-cols-1"} ${compact ? "mt-4 gap-2" : "mt-8 gap-3"}`}>
          {wa && (
            <Action
              compact={compact}
              href={interactive ? `https://wa.me/${wa}` : undefined}
              external
              icon={<MessageCircle className="h-4 w-4" />}
              label="WhatsApp"
            />
          )}
          {tel && (
            <Action
              compact={compact}
              href={interactive ? `tel:+${tel}` : undefined}
              icon={<Phone className="h-4 w-4" />}
              label="Llamar"
            />
          )}
        </div>
      )}

      {compact ? (
        <div className="mt-2 rounded-xl bg-presentacion py-2 text-center font-semibold text-ink">Guardar contacto</div>
      ) : (
        <SaveContactButton
          fileName={live ? `${slugify(c.nombre)}.vcf` : "contacto-ejemplo.vcf"}
          data={{
            nombre: c.nombre,
            cargo: c.cargo,
            empresa: c.empresa,
            telefono: c.telefono ?? c.whatsapp,
            email: c.email,
            sitioWeb: c.sitioWeb,
            nota: live ? null : "Contacto de ejemplo (datos inventados)",
          }}
        />
      )}

      <ul className={`space-y-2 ${compact ? "mt-3" : "mt-8"}`}>
        {c.telefono && !compact && (
          <Row
            compact={compact}
            href={interactive ? `tel:+${tel}` : undefined}
            icon={<Phone className="h-4 w-4" />}
            text={formatPhone(c.telefono)}
            label="Teléfono"
          />
        )}
        {c.email && (
          <Row
            compact={compact}
            href={interactive ? `mailto:${c.email}` : undefined}
            icon={<Mail className="h-4 w-4" />}
            text={c.email}
            label="Correo"
          />
        )}
        {c.sitioWeb && (
          <Row
            compact={compact}
            href={interactive ? c.sitioWeb : undefined}
            external
            icon={<Globe className="h-4 w-4" />}
            text={c.sitioWeb.replace(/^https:\/\//, "").replace(/\/$/, "")}
            label="Sitio web"
          />
        )}
        {c.redes.map((r) => (
          <Row
            key={`${r.red}-${r.url}`}
            compact={compact}
            href={interactive ? r.url : undefined}
            external
            icon={<AtSign className="h-4 w-4" />}
            text={`${getNetwork(r.red)?.label ?? r.red}: ${socialHandle(r.url)}`}
          />
        ))}
      </ul>
    </div>
  );
}

function slugify(text: string) {
  return (
    text
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^A-Za-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .toLowerCase() || "contacto"
  );
}

const actionClasses = "flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-2 font-medium";

function Action({
  icon,
  label,
  compact,
  href,
  external,
}: {
  icon: ReactNode;
  label: string;
  compact: boolean;
  href?: string;
  external?: boolean;
}) {
  const cls = `${actionClasses} ${compact ? "py-2" : "py-3 text-sm"}`;
  const content = (
    <>
      <span className="text-acc" aria-hidden="true">
        {icon}
      </span>
      {label}
    </>
  );
  if (href) {
    return (
      <a
        href={href}
        className={`${cls} transition-colors hover:border-text/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text`}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      >
        {content}
      </a>
    );
  }
  // En la demo los botones no llaman a nadie: son ilustrativos.
  return (
    <span className={cls} aria-disabled="true">
      {content}
    </span>
  );
}

function Row({
  icon,
  text,
  compact,
  href,
  external,
  label,
}: {
  icon: ReactNode;
  text: string;
  compact: boolean;
  href?: string;
  external?: boolean;
  label?: string;
}) {
  const cls = `flex items-center gap-2.5 rounded-xl bg-surface-2/70 ${compact ? "px-3 py-1.5" : "px-4 py-3 text-sm"}`;
  const content = (
    <>
      <span className="text-acc" aria-hidden="true">
        {icon}
      </span>
      {label && <span className="sr-only">{label}: </span>}
      <span className="truncate">{text}</span>
    </>
  );
  return (
    <li>
      {href ? (
        <a
          href={href}
          className={`${cls} transition-colors hover:bg-surface-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-text`}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        >
          {content}
        </a>
      ) : (
        <div className={cls}>{content}</div>
      )}
    </li>
  );
}
