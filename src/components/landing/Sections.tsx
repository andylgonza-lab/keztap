/**
 * Secciones de la landing que no necesitan JavaScript propio
 * (se renderizan en el servidor; solo usan <Reveal> para aparecer).
 */
import { Briefcase, Car, Check, EyeOff, Heart, KeyRound, Lock, MessageCircle, Trash2, UserRound, Users } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { brand, whatsappLink } from "@/config/brand";
import { productColors, type ProductKind } from "@/config/design-tokens";
import { products } from "@/config/products";
import { faqs } from "@/content/faq";
import { formatCLP } from "@/lib/format";
import { HowItWorksSteps } from "./HowItWorks";
import { LiveDemo } from "./LiveDemo";

/* ------------------------------------------------------------------ */
/* 4. Demo en vivo                                                     */
/* ------------------------------------------------------------------ */
export function LiveDemoSection() {
  return (
    <section id="demo" aria-labelledby="demo-title" className="border-y border-border bg-surface/40 py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="demo-title"
          eyebrow="Demo en vivo"
          title="Mira lo que ve quien escanea"
          description="Abre un perfil de ejemplo en tu celular, tal como lo vería otra persona."
          align="left"
        />
        <LiveDemo />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Cómo funciona                                                    */
/* ------------------------------------------------------------------ */
export function HowItWorks() {
  return (
    <section id="como-funciona" aria-labelledby="como-title" className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="como-title"
          eyebrow="Cómo funciona"
          title="Listo en tres pasos"
          description="No necesitas saber de tecnología. Si sabes usar WhatsApp, sabes usar esto."
        />
        <HowItWorksSteps />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Casos de uso                                                     */
/* ------------------------------------------------------------------ */
const useCases: { kind: ProductKind; icon: typeof Users; title: string; text: string }[] = [
  {
    kind: "sos",
    icon: UserRound,
    title: "Un adulto mayor que se desorienta",
    text: "Don Luis sale a caminar y se confunde. Un vecino escanea su pulsera y llama a su hija con un toque.",
  },
  {
    kind: "sos",
    icon: Users,
    title: "Un niño perdido en la playa",
    text: "Tomás se aleja de la familia. El salvavidas escanea su pulsera y ve a quién llamar.",
  },
  {
    kind: "conductor",
    icon: Car,
    title: "Un control en carretera",
    text: "Tienes a mano una copia digital ordenada de tus documentos, protegida con tu PIN. Siempre lleva también los originales.",
  },
  {
    kind: "presentacion",
    icon: Briefcase,
    title: "Una reunión de negocios",
    text: "Acercas tu tarjeta al celular de tu cliente y tu contacto queda guardado. Sin tarjetas de papel que se pierden.",
  },
  {
    kind: "recuerdo",
    icon: Heart,
    title: "Un recuerdo familiar",
    text: "Los audios de la abuela y las fotos del viaje, reunidos en un llavero que la familia puede abrir con un PIN.",
  },
];

export function UseCases() {
  return (
    <section aria-labelledby="casos-title" className="border-y border-border bg-surface/40 py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="casos-title"
          eyebrow="Casos de uso"
          title="Pensado para momentos reales"
        />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((u, i) => {
            const color = productColors[u.kind];
            const product = products.find((p) => p.kind === u.kind)!;
            return (
              <Reveal
                as="li"
                key={u.title}
                delay={(i % 3) * 0.08}
                className="rounded-[var(--radius-card)] border border-border bg-surface p-6"
              >
                <span
                  className="grid h-11 w-11 place-items-center rounded-xl"
                  style={{ background: `${color}1f`, color }}
                >
                  <u.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold">{u.title}</h3>
                <p className="mt-2 leading-relaxed text-text-muted">{u.text}</p>
                <p className="mt-4 text-sm font-medium" style={{ color }}>
                  {product.name}
                </p>
              </Reveal>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 7. Privacidad y seguridad                                           */
/* ------------------------------------------------------------------ */
const privacy = [
  {
    icon: EyeOff,
    title: "Tú decides qué se ve",
    text: "En la pulsera SOS eliges uno por uno los datos visibles. Lo que no marques, nadie lo ve al escanear.",
  },
  {
    icon: KeyRound,
    title: "PIN para lo delicado",
    text: "Los documentos del vehículo y los recuerdos privados solo se abren con tu PIN. Lo guardamos como un código irreversible (hash): ni nosotros podemos leerlo.",
  },
  {
    icon: Lock,
    title: "Archivos protegidos",
    text: "Documentos y recuerdos se guardan en almacenamiento privado y se muestran con enlaces que caducan en minutos.",
  },
  {
    icon: Trash2,
    title: "Control total",
    text: "Puedes editar, pausar o borrar tu información cuando quieras, y retirar tu consentimiento para los datos de salud.",
  },
];

export function Privacy() {
  return (
    <section id="privacidad" aria-labelledby="privacidad-title" className="py-20 sm:py-28">
      <div className="container-page grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <SectionHeading
            id="privacidad-title"
            eyebrow="Privacidad y seguridad"
            title="Tus datos, bajo tu control"
            description="Guardamos solo lo necesario para que el servicio funcione, y cada persona ve únicamente lo que tú permites."
            align="left"
          />
          <Reveal className="mt-8 rounded-2xl border border-border bg-surface p-6 text-sm leading-relaxed text-text-muted">
            <p className="font-semibold text-text">¿Qué guardamos?</p>
            <ul className="mt-3 space-y-2">
              {[
                "Los datos que tú cargas en tu perfil.",
                "Tu correo para iniciar sesión.",
                "Cuándo se escanea tu chip, sin guardar la IP real de quien lo escanea.",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-4">
              No vendemos tus datos. Los datos de salud solo se guardan con tu consentimiento
              expreso, conforme a la Ley 21.719 de protección de datos personales.
            </p>
          </Reveal>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2">
          {privacy.map((p, i) => (
            <Reveal as="li" key={p.title} delay={(i % 2) * 0.08} className="rounded-[var(--radius-card)] border border-border bg-surface p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-gradient-brand text-bg">
                <p.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-5 font-display text-lg font-bold">{p.title}</h3>
              <p className="mt-2 leading-relaxed text-text-muted">{p.text}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 8. Planes y precios                                                 */
/* ------------------------------------------------------------------ */
const planIncludes: Record<ProductKind, string[]> = {
  presentacion: ["Tarjeta PVC con chip NFC y QR", "Perfil editable sin límite de cambios", "Botón guardar contacto"],
  sos: ["Pulsera de silicona con chip NFC y QR", "Datos médicos visibles a tu elección", "Contactos de emergencia"],
  conductor: ["Tarjeta con chip NFC y QR", "Documentos protegidos con PIN", "Aviso de vencimientos"],
  recuerdo: ["Llavero, tarjeta o sticker", "Privado, con PIN o público", "Planes de almacenamiento por definir"],
};

export function Pricing() {
  return (
    <section id="precios" aria-labelledby="precios-title" className="border-y border-border bg-surface/40 py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="precios-title"
          eyebrow="Planes y precios"
          title="Precios claros desde el primer día"
          description="Precios de lanzamiento en pesos chilenos. El envío se calcula según tu región."
        />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((p, i) => {
            const color = productColors[p.kind];
            return (
              <Reveal
                as="li"
                key={p.slug}
                delay={i * 0.06}
                className="flex flex-col rounded-[var(--radius-card)] border border-border bg-surface p-6"
              >
                <span className="h-1 w-10 rounded-full" style={{ background: color }} aria-hidden="true" />
                <h3 className="mt-5 font-display text-lg font-bold">{p.name}</h3>
                <p className="mt-4">
                  {p.priceFrom !== null ? (
                    <>
                      <span className="text-sm text-text-muted">desde </span>
                      <span className="font-display text-3xl font-bold">{formatCLP(p.priceFrom)}</span>
                    </>
                  ) : (
                    <span className="font-display text-2xl font-bold">Por definir</span>
                  )}
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-text-muted">
                  {planIncludes[p.kind].map((f) => (
                    <li key={f} className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0" style={{ color }} aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  {p.priceFrom !== null ? (
                    <ButtonLink
                      href={whatsappLink(`Hola, quiero comprar: ${p.name}`)}
                      external
                      className="w-full"
                      aria-label={`Comprar ${p.name} (abre WhatsApp)`}
                    >
                      Comprar
                    </ButtonLink>
                  ) : (
                    <ButtonLink
                      href={whatsappLink(`Hola, quiero saber cuándo estará disponible: ${p.name}`)}
                      external
                      variant="secondary"
                      className="w-full"
                      aria-label={`Avísame cuando ${p.name} esté disponible (abre WhatsApp)`}
                    >
                      Avísame
                    </ButtonLink>
                  )}
                </div>
              </Reveal>
            );
          })}
        </ul>
        <p className="mt-6 text-center text-xs text-text-muted">
          Precios provisorios, sujetos a cambio. {/* TODO: confirmar si incluyen IVA */}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 9. Testimonios (PLACEHOLDERS FICTICIOS)                             */
/* ------------------------------------------------------------------ */
const testimonials = [
  {
    quote: "Texto de ejemplo: aquí irá la opinión real de un cliente sobre la tarjeta de presentación.",
    name: "Nombre Apellido",
    role: "Cliente de ejemplo · Santiago",
  },
  {
    quote: "Texto de ejemplo: aquí irá la experiencia real de una familia con la pulsera SOS.",
    name: "Nombre Apellido",
    role: "Cliente de ejemplo · Valparaíso",
  },
  {
    quote: "Texto de ejemplo: aquí irá el comentario real de un conductor sobre su tarjeta.",
    name: "Nombre Apellido",
    role: "Cliente de ejemplo · Concepción",
  },
];

export function Testimonials() {
  return (
    <section aria-labelledby="testimonios-title" className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading id="testimonios-title" eyebrow="Testimonios" title="Lo que dirán nuestros clientes" />
        <p className="mx-auto mt-4 w-fit rounded-full border border-dashed border-border bg-surface px-4 py-1.5 text-center text-sm font-medium text-text-muted">
          Testimonios ficticios de ejemplo · se reemplazarán por opiniones reales
        </p>
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal as="li" key={i} delay={i * 0.08}>
              <figure className="flex h-full flex-col rounded-[var(--radius-card)] border border-dashed border-border bg-surface p-6">
                <MessageCircle className="h-6 w-6 text-brand-to" aria-hidden="true" />
                <blockquote className="mt-4 flex-1 leading-relaxed text-text-muted">“{t.quote}”</blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full bg-surface-2 text-sm font-semibold" aria-hidden="true">
                    NA
                  </span>
                  <span>
                    <span className="block text-sm font-semibold">{t.name}</span>
                    <span className="block text-xs text-text-muted">{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 10. FAQ con acordeón (<details> nativo: accesible con teclado)      */
/* ------------------------------------------------------------------ */
export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-title" className="border-y border-border bg-surface/40 py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading id="faq-title" eyebrow="Preguntas frecuentes" title="Resolvemos tus dudas" />
        <div className="mx-auto mt-12 max-w-3xl space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="faq group rounded-2xl border border-border bg-surface open:border-brand-to/40">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-2xl px-6 py-5 font-semibold">
                {f.q}
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-border text-lg leading-none transition-transform duration-300 group-open:rotate-45"
                  aria-hidden="true"
                >
                  +
                </span>
              </summary>
              <div className="px-6 pb-6 leading-relaxed text-text-muted">{f.a}</div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 11. CTA final                                                       */
/* ------------------------------------------------------------------ */
export function FinalCta() {
  return (
    <section aria-labelledby="cta-title" className="py-20 sm:py-28">
      <div className="container-page">
        <Reveal className="relative overflow-hidden rounded-[2rem] border border-border bg-surface px-6 py-16 text-center sm:px-12">
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-gradient-brand opacity-25 blur-3xl" aria-hidden="true" />
          <h2 id="cta-title" className="relative font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            ¿Tienes dudas? <span className="text-gradient">Conversemos.</span>
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-text-muted">
            Te ayudamos a elegir el producto correcto y coordinamos tu pedido por WhatsApp.
          </p>
          <ButtonLink
            href={whatsappLink(`Hola ${brand.name}, quiero más información.`)}
            external
            size="lg"
            className="relative mt-9"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" /> Escríbenos por WhatsApp
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
