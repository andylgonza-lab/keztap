import { ArrowRight } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { Counter } from "@/components/motion/Counter";
import { CardProfileView } from "@/components/profile/CardProfileView";
import { ButtonLink } from "@/components/ui/Button";
import { HeroPhone } from "./HeroPhone";

const stats = [
  { value: 4, label: "productos en una sola plataforma" },
  { value: 0, label: "apps que descargar" },
  { value: 0, label: "baterías que cargar" },
  { value: 16, label: "regiones con envío" },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden pt-28 sm:pt-32">
      {/* Fondo decorativo */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        <div className="absolute -top-40 left-1/2 h-[36rem] w-[56rem] -translate-x-1/2 rounded-full bg-brand-from/20 blur-[120px]" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#1f2a4420_1px,transparent_1px),linear-gradient(to_bottom,#1f2a4420_1px,transparent_1px)] bg-[size:48px_48px] [mask-image:radial-gradient(ellipse_at_top,black_30%,transparent_70%)]" />
      </div>

      <div className="container-page grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface/70 px-3.5 py-1.5 text-xs font-medium text-text-muted">
            <span className="h-1.5 w-1.5 rounded-full bg-success" aria-hidden="true" />
            Chip NFC + código QR · Envío a todo Chile
          </p>
          <h1
            id="hero-title"
            className="mt-6 font-display text-4xl font-bold leading-[1.05] tracking-tight text-balance sm:text-5xl lg:text-6xl"
          >
            Tu información, <span className="text-gradient">a un toque.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-text-muted text-pretty lg:mx-0">
            Tarjetas, pulseras, llaveros y stickers con chip. Los acercas a un celular y se abre
            tu perfil: tu contacto, tus datos de emergencia, los documentos de tu auto o tus
            recuerdos. Sin apps y sin batería.
          </p>
          <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <ButtonLink href="#productos" size="lg" className="w-full sm:w-auto">
              Ver productos <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="#como-funciona" variant="secondary" size="lg" className="w-full sm:w-auto">
              Cómo funciona
            </ButtonLink>
          </div>
        </div>

        <HeroPhone
          idle={
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <LogoMark className="h-12 w-12" gradientId="logo-grad-phone" />
              <p className="px-8 text-xs text-text-muted">Acerca una tarjeta para abrir el perfil</p>
            </div>
          }
          profile={<CardProfileView compact />}
        />
      </div>

      {/* Barra de cifras */}
      <div className="container-page pb-6">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-surface/80 px-5 py-6 text-center">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block font-display text-3xl font-bold text-gradient sm:text-4xl">
                  <Counter to={s.value} />
                </span>
                <span className="mt-1 block text-sm text-text-muted" aria-hidden="true">
                  {s.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
