import { MessageCircle, ShieldCheck, Truck, Unplug } from "lucide-react";
import { Reveal } from "@/components/motion/Reveal";

const items = [
  // Publicar solo lo que sea cierto (CLAUDE.md §5.7).
  {
    icon: Truck,
    title: "Te la entregamos en mano",
    text: "Gratis en Los Álamos y alrededores. En Cañete, Curanilahue, Lebu y Arauco, lo coordinamos contigo.",
  },
  {
    icon: ShieldCheck,
    title: "Pagas de forma segura",
    text: "Nunca te pediremos los datos de tu tarjeta bancaria por WhatsApp.",
  },
  {
    icon: Unplug,
    title: "Sin apps ni pilas",
    text: "No hay que cargar nada. Y quien la recibe tampoco instala nada.",
  },
  {
    icon: MessageCircle,
    title: "Te ayudamos por WhatsApp",
    text: "Nos escribes, te respondemos y te ayudamos a elegir.",
  },
];

export function TrustBar() {
  return (
    <section aria-label="Por qué puedes confiar" className="py-10">
      <ul className="container-page grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, i) => (
          <Reveal as="li" key={item.title} delay={i * 0.06} className="flex gap-4 rounded-2xl p-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-border bg-surface text-acc">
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
