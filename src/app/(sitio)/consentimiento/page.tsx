import { legalVersions } from "@/config/legal";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { textoConsentimientoSos } from "@/lib/sos-consent";

export const metadata: Metadata = {
  title: "Consentimiento para datos de salud",
  description: "Texto de consentimiento expreso para el tratamiento de datos de salud en la pulsera SOS.",
  alternates: { canonical: "/consentimiento" },
};

const resumen = [
  "Los datos de salud son delicados, por eso te pedimos permiso antes de guardarlos.",
  "Solo se muestra lo que tú marcas como visible.",
  "Puedes retirar tu permiso cuando quieras: tus datos de salud se borran.",
  "Si la pulsera es para un niño o alguien a tu cuidado, el permiso lo da quien lo cuida.",
];

export default function ConsentimientoPage() {
  return (
    <LegalPage title="Consentimiento para el tratamiento de datos de salud" version={legalVersions.consentimiento_salud} resumen={resumen}>
      <section>
        <h2>¿Por qué te pedimos esto?</h2>
        <p>
          Los datos de salud (grupo sanguíneo, alergias, enfermedades, medicamentos) son datos
          sensibles según la Ley 21.719. Solo podemos guardarlos y mostrarlos en tu pulsera SOS si
          nos das tu consentimiento expreso.
        </p>
      </section>
      <section>
        <h2>Texto del consentimiento</h2>
        <p>Si la pulsera es para ti:</p>
        <p className="rounded-2xl border border-border bg-surface p-5 text-text">{textoConsentimientoSos("mi")}</p>
        <p>Si la pulsera es para alguien a tu cuidado:</p>
        <p className="rounded-2xl border border-border bg-surface p-5 text-text">{textoConsentimientoSos("otra")}</p>
      </section>
      <section>
        <h2>Cómo se registra</h2>
        <ul>
          <li>Se guarda la fecha y hora en que aceptas, la versión de este texto y si lo diste para ti o para alguien a tu cuidado.</li>
          <li>Solo se muestran los datos que marcas como visibles. La fecha de nacimiento nunca se muestra: solo la edad, si la marcas.</li>
          <li>Sin consentimiento, el sistema no permite guardar datos de salud.</li>
          <li>Si lo retiras, tus datos de salud se borran y el perfil deja de mostrarse.</li>
        </ul>
      </section>
      <section>
        <h2>Menores de edad y personas a tu cuidado</h2>
        <p>
          Si la pulsera es para un niño, niña o adolescente, o para una persona que no puede dar su
          autorización, la da su madre, padre, tutor o representante legal. Si es para un adulto que
          sí puede decidir (por ejemplo, tu mamá o tu papá), necesitas contar con su autorización.
        </p>
        <p>[Por revisar con asesoría legal antes de vender.]</p>
      </section>
    </LegalPage>
  );
}
