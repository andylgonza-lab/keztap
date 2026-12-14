import { legalVersions } from "@/config/legal";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: `Cómo ${brand.name} trata tus datos personales conforme a la Ley 21.719.`,
  alternates: { canonical: "/privacidad" },
};

export default function PrivacidadPage() {
  return (
    <LegalPage title="Política de privacidad" version={legalVersions.privacidad}>
      <section>
        <h2>1. Responsable del tratamiento</h2>
        <p>
          {brand.name} {/* TODO: razón social, RUT y domicilio */}[razón social, RUT y domicilio
          por completar]. Contacto para temas de datos personales:{" "}
          <a className="text-acc underline" href={`mailto:${brand.email}`}>{brand.email}</a>.
        </p>
      </section>
      <section>
        <h2>2. Qué datos tratamos</h2>
        <ul>
          <li>Datos de cuenta: correo electrónico.</li>
          <li>Datos de compra y envío: nombre, teléfono, dirección, región y comuna.</li>
          <li>Datos de perfil que tú cargas: contacto, redes, documentos del vehículo, recuerdos.</li>
          <li>Datos sensibles de salud (solo pulsera SOS y solo con tu consentimiento expreso).</li>
          <li>Registro de escaneos: fecha, chip y un código irreversible derivado de la IP (no la IP real).</li>
        </ul>
      </section>
      <section>
        <h2>3. Para qué los usamos y con qué base legal</h2>
        <ul>
          <li>Prestar el servicio que contrataste (ejecución del contrato).</li>
          <li>Procesar pagos y envíos (ejecución del contrato y obligaciones legales).</li>
          <li>Mostrar datos de salud en tu perfil SOS (consentimiento expreso, revocable).</li>
          <li>Seguridad y prevención de abusos (interés legítimo).</li>
        </ul>
        <p>No vendemos ni cedemos tus datos a terceros con fines comerciales.</p>
      </section>
      <section>
        <h2>4. Quién ve tus datos</h2>
        <p>
          Lo que tú publicas en tu perfil lo ve quien escanee tu chip. Los datos marcados como no
          visibles, los documentos y los recuerdos privados no se muestran públicamente.
        </p>
      </section>
      <section>
        <h2>5. Proveedores y transferencias internacionales</h2>
        <p>
          Usamos proveedores de infraestructura que pueden almacenar datos fuera de Chile
          (alojamiento web, base de datos y pagos). {/* TODO: listar proveedores y países */}
          [Listado de proveedores, países y garantías por completar.]
        </p>
      </section>
      <section>
        <h2>6. Cuánto tiempo los guardamos</h2>
        <p>
          Mientras tu cuenta esté activa y, después, solo el tiempo que exija la ley (por ejemplo,
          registros tributarios). Los registros de escaneo se eliminan a los 12 meses.
        </p>
      </section>
      <section>
        <h2>7. Tus derechos</h2>
        <p>
          Conforme a la Ley 21.719, puedes ejercer tus derechos de acceso, rectificación,
          supresión, oposición, portabilidad y bloqueo, y retirar tu consentimiento en cualquier
          momento, escribiendo a {brand.email}. También puedes reclamar ante la Agencia de
          Protección de Datos Personales.
        </p>
      </section>
      <section>
        <h2>8. Seguridad</h2>
        <p>
          Aplicamos control de acceso por usuario, PIN guardado como hash, almacenamiento privado
          con enlaces temporales y registro mínimo de datos.
        </p>
      </section>
      <section>
        <h2>9. Cambios a esta política</h2>
        <p>Si cambiamos esta política te avisaremos y, cuando corresponda, pediremos tu aceptación.</p>
      </section>
    </LegalPage>
  );
}
