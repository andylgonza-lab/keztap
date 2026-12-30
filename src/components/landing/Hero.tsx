import { ArrowRight } from "lucide-react";
import { LogoMark } from "@/components/brand/Logo";
import { Counter } from "@/components/motion/Counter";
import { CardProfileView } from "@/components/profile/CardProfileView";
import { PetProfileView } from "@/components/profile/PetProfileView";
import { ButtonLink } from "@/components/ui/Button";
import { HeroConductor } from "./HeroConductor";
import { HeroPhone, type HeroSlide } from "./HeroPhone";

/** Lo que se acerca al celular en cada vuelta del hero (datos de ejemplo). */
const heroSlides: HeroSlide[] = [
  { key: "tarjeta", variant: "presentacion", label: "Tarjeta de presentación", profile: <CardProfileView compact /> },
  { key: "mascota", variant: "mascota", label: "Placa para mascotas", profile: <PetProfileView compact /> },
  { key: "conductor", variant: "conductor", label: "Tarjeta de conductor", profile: <HeroConductor /> },
];

const stats = [
  { value: 5, label: "formas de llevar lo importante" },
  { value: 0, label: "apps que instalar" },
  { value: 0, label: "pilas que cambiar" },
  { value: 1, label: "toque y listo" },
];

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative overflow-hidden pt-32 sm:pt-36">
      {/* Fondo decorativo */}
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden="true">
        {/* Brillos difusos con los colores del tema */}
        <div className="absolute -left-16 top-10 h-80 w-80 rounded-full bg-[var(--b1)] opacity-[var(--bo)] blur-[80px] animate-blob" />
        <div className="absolute -right-10 bottom-24 h-72 w-72 rounded-full bg-[var(--b2)] opacity-[var(--bo)] blur-[80px] animate-blob [animation-delay:-5s]" />
      </div>

      <div className="container-page grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="text-center lg:text-left">
          <p className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-text backdrop-blur">
            <span className="h-1.5 w-1.5 rounded-full bg-[rgb(var(--pc2))]" aria-hidden="true" />
            Para ti y para los tuyos
          </p>
          <h1
            id="hero-title"
            className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-[-0.03em] text-balance sm:text-5xl lg:text-6xl"
          >
            Tu información, <span className="text-accent">a un toque.</span>
          </h1>
          <p className="mx-auto mt-6 max-w-xl text-lg leading-relaxed text-text-muted text-pretty lg:mx-0">
            Una tarjeta, una pulsera o una placa que lleva lo importante por ti: tu contacto, tus
            datos de emergencia, los de tu mascota, los papeles del auto o tus recuerdos. Acércala a un celular y listo. No hay
            que instalar nada.
          </p>
          <div className="mt-9 flex flex-col items-center gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <ButtonLink href="#productos" size="lg" className="w-full sm:w-auto">
              Quiero la mía <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </ButtonLink>
            <ButtonLink href="#como-funciona" variant="secondary" size="lg" className="w-full sm:w-auto">
              Ver cómo funciona
            </ButtonLink>
          </div>
        </div>

        <HeroPhone
          idle={
            <div className="flex h-full flex-col items-center justify-center gap-4 text-center">
              <LogoMark className="h-12 w-12" gradientId="logo-grad-phone" />
              <p className="px-8 text-xs text-text-muted">Acerca una tarjeta y se abre su página</p>
            </div>
          }
          slides={heroSlides}
        />
      </div>

      {/* Barra de cifras */}
      <div className="container-page pb-6">
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-border bg-border sm:grid-cols-4">
          {stats.map((s) => (
            <div key={s.label} className="bg-bg/85 px-5 py-6 text-center backdrop-blur">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block font-display text-3xl font-extrabold sm:text-4xl">
                  <span className="text-accent">
                    <Counter to={s.value} />
                  </span>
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
