import { BadgeCheck, ShieldCheck, Truck, Unplug } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";

const items = [
  {
    icon: Truck,
    title: "Envío a todo Chile",
    text: "Despachamos a cualquier región. Costo y plazo se informan antes de pagar.",
  },
  {
    icon: ShieldCheck,
    title: "Pago seguro",
    text: "Pagas mediante una plataforma de pagos chilena. No guardamos datos de tu tarjeta.",
  },
  {
    icon: Unplug,
    title: "Sin apps ni batería",
    text: "El chip no necesita carga. Quien lo escanea tampoco instala nada.",
  },
  {
    icon: BadgeCheck,
    title: "Garantía",
    // TODO: definir el plazo exacto de garantía antes de publicar.
    text: "Si el chip falla por un defecto de fabricación, te lo cambiamos.",
  },
];

export function TrustBar() {
  return (
    <section aria-label="Por qué confiar en nosotros" className="py-10">
      <ul className="container-page grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => (
          <Reveal as="li" key={item.title} delay={i * 0.06} className="flex gap-4 rounded-2xl p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-surface text-brand-to">
              <item.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-text-muted">{item.text}</p>
            </div>
          </Reveal>
        ))}
      </ul>
    </section>
  );
}
