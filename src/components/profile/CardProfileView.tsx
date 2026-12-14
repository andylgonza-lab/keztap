import { AtSign, Globe, Mail, MessageCircle, Phone } from "lucide-react";
import type { ReactNode } from "react";
import { demoCard } from "@/content/demo";
import { SaveContactButton } from "./SaveContactButton";

type Props = {
  /** compact: versión miniatura dentro del mockup de celular (no interactiva). */
  compact?: boolean;
};

/** Vista de una tarjeta de presentación con datos de demostración. */
export function CardProfileView({ compact = false }: Props) {
  const c = demoCard;
  return (
    <div className={compact ? "px-4 pt-8 pb-4 text-[11px]" : "px-6 pt-10 pb-8"}>
      <div className="flex flex-col items-center text-center">
        <div
          className={`grid place-items-center rounded-full bg-gradient-to-br from-presentacion to-brand-from font-display font-bold text-bg ${
            compact ? "h-14 w-14 text-lg" : "h-24 w-24 text-3xl"
          }`}
          aria-hidden="true"
        >
          {c.iniciales}
        </div>
        <p className={`mt-3 font-display font-bold ${compact ? "text-base" : "text-2xl"}`}>
          {c.nombre}
        </p>
        <p className="text-text-muted">
          {c.cargo} · {c.empresa}
        </p>
        {!compact && <p className="mt-3 max-w-xs text-sm text-text-muted">{c.bio}</p>}
      </div>

      <div className={`grid grid-cols-2 ${compact ? "mt-4 gap-2" : "mt-8 gap-3"}`}>
        <Action compact={compact} icon={<MessageCircle className="h-4 w-4" />} label="WhatsApp" />
        <Action compact={compact} icon={<Phone className="h-4 w-4" />} label="Llamar" />
      </div>

      {compact ? (
        <div className="mt-2 rounded-xl bg-presentacion py-2 text-center font-semibold text-bg">
          Guardar contacto
        </div>
      ) : (
        <SaveContactButton />
      )}

      <ul className={`space-y-2 ${compact ? "mt-3" : "mt-8"}`}>
        <Row compact={compact} icon={<Mail className="h-4 w-4" />} text={c.email} />
        <Row compact={compact} icon={<Globe className="h-4 w-4" />} text={c.sitioWeb.replace("https://", "")} />
        {c.redes.map((r) => (
          <Row
            key={r.red}
            compact={compact}
            icon={<AtSign className="h-4 w-4" />}
            text={`${r.red}: ${r.usuario}`}
          />
        ))}
      </ul>
    </div>
  );
}

function Action({ icon, label, compact }: { icon: ReactNode; label: string; compact: boolean }) {
  // En la demo los botones no llaman a nadie: son ilustrativos.
  return (
    <span
      className={`flex items-center justify-center gap-1.5 rounded-xl border border-border bg-surface-2 font-medium ${
        compact ? "py-2" : "py-3 text-sm"
      }`}
      aria-disabled="true"
    >
      <span className="text-presentacion">{icon}</span>
      {label}
    </span>
  );
}

function Row({ icon, text, compact }: { icon: ReactNode; text: string; compact: boolean }) {
  return (
    <li
      className={`flex items-center gap-2.5 rounded-xl bg-surface-2/70 ${
        compact ? "px-3 py-1.5" : "px-4 py-3 text-sm"
      }`}
    >
      <span className="text-presentacion" aria-hidden="true">
        {icon}
      </span>
      <span className="truncate">{text}</span>
    </li>
  );
}
