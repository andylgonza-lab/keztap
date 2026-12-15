/**
 * Secciones de la landing que no necesitan JavaScript propio
 * (se renderizan en el servidor; solo usan <Reveal> para aparecer).
 */
import {
  Briefcase,
  Car,
  Check,
  EyeOff,
  Gift,
  Heart,
  KeyRound,
  Lock,
  MessageCircle,
  PawPrint,
  Trash2,
  UserPlus,
  UserRound,
  Users,
} from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { SectionHeading } from "@/components/ui/SectionHeading";
import Link from "next/link";
import { brand, whatsappDefaultMessage, whatsappLink } from "@/config/brand";
import { productColors, type ProductKind } from "@/config/design-tokens";
import { getProduct, type Product } from "@/config/products";
import { faqs } from "@/content/faq";
import { formatCLP } from "@/lib/format";
import { RENOVACION_ANUAL } from "@/lib/recuerdos";
import { HowItWorksSteps } from "./HowItWorks";
import { LiveDemo } from "./LiveDemo";
import { YourCircle } from "./YourCircle";

/* ------------------------------------------------------------------ */
/* 4. Demo en vivo                                                     */
/* ------------------------------------------------------------------ */
export function LiveDemoSection() {
  return (
    <section id="demo" aria-labelledby="demo-title" className="border-y border-border bg-surface/40 py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="demo-title"
          eyebrow="Pruébalo"
          title="Mira lo que ve la otra persona"
          description="Abre una página de ejemplo, igual a la que verá quien acerque su celular a tu tarjeta."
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
          title="Así de simple"
          description={`No necesitas saber de tecnología. Si sabes usar WhatsApp, sabes usar ${brand.name}.`}
        />
        <HowItWorksSteps />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 5b. Tu círculo (CLAUDE.md §5.7)                                     */
/* ------------------------------------------------------------------ */
export function Circle() {
  return (
    <section id="tu-circulo" aria-labelledby="circulo-title" className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="circulo-title"
          eyebrow="Tu círculo"
          title={
            <>
              Todo lo que te conecta, <span className="text-accent">en un solo toque</span>
            </>
          }
          description={`Tu familia, tus clientes, tus amigos y quien te ayude en un momento difícil. ${brand.name} hace que lleguen a ti, y tú a ellos, sin vueltas.`}
        />
        <YourCircle />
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
    title: "Cuando alguien se desorienta",
    text: "Tu papá sale a caminar y se desorienta. Alguien lo ve, acerca su celular a la pulsera y encuentra a quién llamar. En minutos, ya estás hablando con esa persona.",
  },
  {
    kind: "presentacion",
    icon: Briefcase,
    title: "Cuando conoces a alguien",
    text: "Conoces a alguien en un evento. En vez de buscar un papel, acercas tu tarjeta. Ya tiene tu WhatsApp y a qué te dedicas.",
  },
  {
    kind: "conductor",
    icon: Car,
    title: "Cuando te piden los papeles",
    text: "Te piden los papeles del auto. Los abres desde tu tarjeta, con tu clave, sin buscar en la guantera. Igual lleva siempre los originales.",
  },
  {
    kind: "recuerdo",
    icon: Heart,
    title: "Cuando quieres guardar una voz",
    text: "Quieres guardar la voz de tu abuela. Un audio, unas fotos, los saludos de cumpleaños. Quedan guardados y a mano para tu familia.",
  },
  {
    kind: "mascota",
    icon: PawPrint,
    title: "Cuando tu perro se escapa",
    text: "Tu perro se arranca por la reja. Un vecino lo encuentra, acerca su celular a la placa y te escribe por WhatsApp con su ubicación. Esa misma tarde vuelve a casa.",
  },
  {
    kind: "sos",
    icon: Users,
    title: "Cuando un niño se pierde",
    text: "Tu hijo se aleja en la playa. Quien lo encuentra acerca su celular a la pulsera y ve tu número. Se reencuentran más rápido.",
  },
];

export function UseCases() {
  return (
    <section aria-labelledby="casos-title" className="border-y border-border bg-surface/40 py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="casos-title"
          eyebrow="En la vida real"
          title="Momentos en que hace la diferencia"
        />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {useCases.map((u, i) => {
            const color = productColors[u.kind];
            const product = getProduct(u.kind);
            return (
              <Reveal
                as="li"
                key={u.title}
                delay={(i % 3) * 0.08}
                className="rounded-[var(--radius-card)] border border-border bg-surface p-6"
              >
                <span
                  className="grid h-11 w-11 place-items-center rounded-xl text-ink"
                  style={{ background: color }}
                >
                  <u.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-5 font-display text-lg font-bold">{u.title}</h3>
                <p className="mt-2 leading-relaxed text-text-muted">{u.text}</p>
                <p className="mt-4 flex items-center gap-2 text-sm font-medium text-text-muted">
                  <span className="h-2 w-2 rounded-full" style={{ background: color }} aria-hidden="true" />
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
    text: "Eliges uno por uno los datos que aparecen. Lo que no marques, no lo ve nadie.",
  },
  {
    icon: KeyRound,
    title: "Lo delicado, con clave",
    text: "Los papeles del auto y los recuerdos privados se abren solo con tu clave. La guardamos de forma que ni nosotros podemos leerla.",
  },
  {
    icon: Lock,
    title: "Guardado con cuidado",
    text: "Tus documentos y recuerdos no quedan a la vista de cualquiera. Cuando los abres, el acceso dura solo unos minutos.",
  },
  {
    icon: Trash2,
    title: "Cambias o borras cuando quieras",
    text: "Puedes cambiar o borrar tus datos cuando quieras. Y si pierdes tu tarjeta, nos avisas y la desactivamos.",
  },
];

export function Privacy() {
  return (
    <section id="privacidad" aria-labelledby="privacidad-title" className="py-20 sm:py-28">
      <div className="container-page grid gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
        <div>
          <SectionHeading
            id="privacidad-title"
            eyebrow="Privacidad"
            title="Tu información es tuya"
            description="Tú decides qué se muestra y a quién. Lo más delicado, como tus datos de salud o tus documentos, lo cuidamos con especial atención."
            align="left"
          />
          <Reveal className="mt-8 rounded-2xl border border-border bg-surface p-6 text-sm leading-relaxed text-text-muted">
            <p className="font-semibold text-text">Lo que guardamos, y nada más</p>
            <ul className="mt-3 space-y-2">
              {[
                "Lo que tú escribes en tu página.",
                "Tu correo, para que puedas entrar a tu espacio.",
                "Cuándo se abre tu página, sin guardar la dirección real de quien la abrió.",
              ].map((t) => (
                <li key={t} className="flex gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-acc" aria-hidden="true" />
                  {t}
                </li>
              ))}
            </ul>
            <p className="mt-4">
              No vendemos tus datos. Tus datos de salud solo se guardan si tú das tu permiso, como
              pide la ley chilena de datos personales (Ley 21.719), y puedes retirarlo cuando
              quieras.
            </p>
            <p className="mt-3">
              El detalle está en nuestra{" "}
              <Link href="/privacidad" className="font-semibold text-text underline underline-offset-4">
                política de privacidad
              </Link>
              .
            </p>
          </Reveal>
        </div>
        <ul className="grid gap-5 sm:grid-cols-2">
          {privacy.map((p, i) => (
            <Reveal as="li" key={p.title} delay={(i % 2) * 0.08} className="rounded-[var(--radius-card)] border border-border bg-surface p-6">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-hd text-hd-text">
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
/** Promociones que vienen. Sin precio hasta definirlo (se muestran como "Próximamente"). */
const promos = [
  {
    icon: Users,
    title: "Pack familia",
    text: "Pulseras SOS para tus papás, tus hijos y para ti, a mejor precio por llevar varias.",
  },
  {
    icon: Gift,
    title: "Para ti y los tuyos",
    text: "Tu tarjeta de presentación y una pulsera SOS, juntas.",
  },
  {
    icon: UserPlus,
    title: "Recomienda a alguien",
    text: "Si alguien compra porque tú le contaste, los dos reciben un descuento en su próxima compra.",
  },
];

const planIncludes: Record<ProductKind, string[]> = {
  presentacion: ["Tu tarjeta, lista para acercar", "Tu página, que cambias cuando quieras", "Botón para guardarte en contactos"],
  sos: ["Tu pulsera de silicona", "Tú eliges qué datos se ven", "Tus contactos de emergencia"],
  mascota: ["La placa para su collar", "Su foto, su nombre y a quién llamar", "Modo búsqueda si se pierde"],
  conductor: ["Tu tarjeta para el auto", "Documentos protegidos con tu clave", "Fechas de vencimiento a la vista"],
  recuerdo: [
    "Llavero, tarjeta o sticker",
    "Básico: 100 MB, chats solo con su texto",
    "Premium: 250 MB, chats completos con fotos y audios",
    `3 años incluidos; después, ${formatCLP(RENOVACION_ANUAL)} al año`,
  ],
};

/** products: catálogo con precios de Supabase (ver lib/catalog.ts). */
export function Pricing({ products }: { products: Product[] }) {
  return (
    <section id="precios" aria-labelledby="precios-title" className="border-y border-border bg-surface/40 py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading
          id="precios-title"
          eyebrow="Precios"
          title="Sabes cuánto pagas desde el principio"
          description="Precios en pesos chilenos. Por ahora te la entregamos en mano y coordinamos el pago contigo por WhatsApp."
        />
        <ul className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p, i) => {
            const color = productColors[p.kind];
            return (
              <Reveal
                as="li"
                key={p.slug}
                delay={i * 0.06}
                className="flex flex-col rounded-[var(--radius-card)] border border-border bg-surface p-6"
              >
                <span className="h-1.5 w-10 rounded-full" style={{ background: color }} aria-hidden="true" />
                <h3 className="mt-5 font-display text-lg font-bold">{p.name}</h3>
                <p className="mt-4">
                  {p.price !== null ? (
                    <>
                      {p.premiumPrice != null && <span className="block text-xs text-text-muted">Plan Básico</span>}
                      <span className="font-display text-3xl font-bold">{formatCLP(p.price)}</span>
                      {p.premiumPrice != null && (
                        <span className="mt-1 block text-sm text-text-muted">
                          Premium: <strong className="text-text">{formatCLP(p.premiumPrice)}</strong>
                        </span>
                      )}
                    </>
                  ) : (
                    <span className="font-display text-2xl font-bold">Próximamente</span>
                  )}
                </p>
                <ul className="mt-6 space-y-2.5 text-sm text-text-muted">
                  {planIncludes[p.kind].map((f) => (
                    <li key={f} className="flex gap-2">
                      <span className="mt-0.5 grid h-4.5 w-4.5 shrink-0 place-items-center rounded-full" style={{ background: color }} aria-hidden="true">
                        <Check className="h-3 w-3 text-ink" strokeWidth={3} />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  {p.price !== null ? (
                    <ButtonLink
                      href={whatsappLink(`Hola, me interesa: ${p.name}`)}
                      external
                      className="w-full"
                      aria-label={`Quiero ${p.name} (abre WhatsApp)`}
                    >
                      La quiero
                    </ButtonLink>
                  ) : (
                    <ButtonLink
                      href={whatsappLink(`Hola, avísenme cuando esté disponible: ${p.name}`)}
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

        <div className="mt-14">
          <h3 className="text-center font-display text-xl font-bold">Promociones</h3>
          <p className="mt-2 text-center text-sm text-text-muted">Estamos preparándolas. Si te interesa alguna, escríbenos y te avisamos.</p>
          <ul className="mt-6 grid gap-5 md:grid-cols-3">
            {promos.map((promo, i) => (
              <Reveal
                as="li"
                key={promo.title}
                delay={i * 0.06}
                className="flex gap-4 rounded-[var(--radius-card)] border border-dashed border-border bg-surface/70 p-5"
              >
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-surface text-acc">
                  <promo.icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold">{promo.title}</span>
                    <span className="rounded-full border border-border bg-surface-2 px-2.5 py-0.5 text-xs font-semibold">Próximamente</span>
                  </p>
                  <p className="mt-1 text-sm leading-relaxed text-text-muted">{promo.text}</p>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>

        <p className="mt-8 text-center text-xs text-text-muted">
          Precios de referencia: pueden cambiar antes del lanzamiento. {/* TODO: confirmar si incluyen IVA */}
        </p>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 9. Testimonios: SOLO REALES. Mientras no existan, ejemplos marcados */
/* ------------------------------------------------------------------ */
const testimonials = [
  {
    quote: "Ejemplo: aquí irá lo que nos cuente una persona real sobre su tarjeta de presentación.",
    name: "Nombre de ejemplo",
    role: "Ejemplo · Ciudad",
  },
  {
    quote: "Ejemplo: aquí irá la experiencia real de una familia con su pulsera SOS.",
    name: "Nombre de ejemplo",
    role: "Ejemplo · Ciudad",
  },
  {
    quote: "Ejemplo: aquí irá el comentario real de alguien que usa su tarjeta de conductor.",
    name: "Nombre de ejemplo",
    role: "Ejemplo · Ciudad",
  },
];

export function Testimonials() {
  return (
    <section aria-labelledby="testimonios-title" className="py-20 sm:py-28">
      <div className="container-page">
        <SectionHeading id="testimonios-title" eyebrow="Testimonios" title="Lo que cuenta la gente" />
        <p className="mx-auto mt-4 w-fit rounded-full border border-dashed border-border bg-surface px-4 py-1.5 text-center text-sm font-medium text-text-muted">
          Ejemplo · aquí irán opiniones reales cuando las tengamos
        </p>
        <ul className="mt-12 grid gap-5 md:grid-cols-3">
          {testimonials.map((t, i) => (
            <Reveal as="li" key={i} delay={i * 0.08}>
              <figure className="flex h-full flex-col rounded-[var(--radius-card)] border border-dashed border-border bg-surface p-6">
                <MessageCircle className="h-6 w-6 text-acc" aria-hidden="true" />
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
        <SectionHeading id="faq-title" eyebrow="Preguntas frecuentes" title="Lo que más nos preguntan" />
        <div className="mx-auto mt-12 max-w-3xl space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="faq group rounded-2xl border border-border bg-surface open:border-acc/40">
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
          <div className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[40rem] -translate-x-1/2 rounded-full bg-hd opacity-[var(--bo)] blur-3xl" aria-hidden="true" />
          <h2 id="cta-title" className="relative font-display text-3xl font-bold tracking-tight text-balance sm:text-4xl">
            <span className="text-accent">¿Hablamos?</span>
          </h2>
          <p className="relative mx-auto mt-4 max-w-xl text-lg text-text-muted">
            Cuéntanos qué necesitas y te ayudamos a elegir. Sin compromiso.
          </p>
          <ButtonLink
            href={whatsappLink(whatsappDefaultMessage)}
            external
            size="lg"
            className="relative mt-9"
          >
            <MessageCircle className="h-5 w-5" aria-hidden="true" /> Escribir por WhatsApp
          </ButtonLink>
        </Reveal>
      </div>
    </section>
  );
}
