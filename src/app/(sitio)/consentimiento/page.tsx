import { legalVersions } from "@/config/legal";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Consentimiento para datos de salud",
  description: "Texto de consentimiento expreso para el tratamiento de datos de salud en la pulsera SOS.",
  alternates: { canonical: "/consentimiento" },
};

export default function ConsentimientoPage() {
  return (
    <LegalPage title="Consentimiento para el tratamiento de datos de salud" version={legalVersions.consentimiento_salud}>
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
        <p className="rounded-2xl border border-border bg-surface p-5 text-text">
          Autorizo a {brand.name} a almacenar los datos de salud que yo ingrese en mi perfil SOS y
          a mostrar únicamente los que yo marque como visibles a cualquier persona que escanee mi
          pulsera o su código QR, con el fin de facilitar mi atención en una emergencia. Entiendo
          que puedo modificar qué datos se muestran y retirar este consentimiento en cualquier
          momento, lo que implicará la eliminación de mis datos de salud.
        </p>
      </section>
      <section>
        <h2>Cómo se registra</h2>
        <ul>
          <li>Se guarda la fecha y hora en que aceptas, y la versión de este texto.</li>
          <li>Sin consentimiento, el sistema no permite guardar datos de salud.</li>
          <li>Si lo retiras, tus datos de salud se borran y el perfil deja de mostrarse.</li>
        </ul>
      </section>
      <section>
        <h2>Menores de edad y personas a tu cuidado</h2>
        <p>
          [Por definir: consentimiento otorgado por padres, madres, tutores o representantes
          legales.]
        </p>
      </section>
    </LegalPage>
  );
}
