import { legalVersions } from "@/config/legal";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: `Condiciones de compra y uso de los productos y la plataforma ${brand.name}.`,
  alternates: { canonical: "/terminos" },
};

export default function TerminosPage() {
  return (
    <LegalPage title="Términos y condiciones" version={legalVersions.terminos}>
      <section>
        <h2>1. El servicio</h2>
        <p>
          {brand.name} vende productos físicos con chip NFC y código QR que abren un perfil en
          línea administrado por el cliente: tarjeta de presentación, pulsera SOS, tarjeta de
          conductor y recuerdos.
        </p>
      </section>
      <section>
        <h2>2. Compras, precios y envíos</h2>
        <p>
          Los precios se expresan en pesos chilenos. El costo y plazo de envío se informan antes de
          pagar. {/* TODO: IVA, plazos, derecho a retracto (Ley 19.496) */}[Condiciones de
          despacho, cambios, devoluciones y derecho a retracto por completar.]
        </p>
      </section>
      <section>
        <h2>3. Garantía</h2>
        <p>[Plazo y condiciones de garantía por definir.]</p>
      </section>
      <section>
        <h2>4. Limitaciones importantes</h2>
        <ul>
          <li>Los productos no tienen GPS ni permiten ubicar a una persona.</li>
          <li>
            La pulsera SOS no reemplaza los servicios de emergencia. Ante una emergencia, llama al
            131 (SAMU), 132 (Bomberos) o 133 (Carabineros).
          </li>
          <li>
            La tarjeta de conductor es una copia digital de respaldo. No garantizamos su aceptación
            en fiscalizaciones; el titular debe portar los documentos originales que exige la ley.
          </li>
          <li>
            El funcionamiento depende de que el celular que escanea tenga NFC o cámara y conexión a
            internet.
          </li>
        </ul>
      </section>
      <section>
        <h2>5. Recuerdos y almacenamiento</h2>
        <p>
          Los archivos se guardan mientras el plan esté vigente, según las condiciones del plan
          contratado. [Condiciones de almacenamiento, límites, descarga de copias y aviso en caso de
          cierre del servicio por definir.]
        </p>
      </section>
      <section>
        <h2>6. Uso aceptable</h2>
        <p>
          El cliente es responsable del contenido que publica y no puede usar la plataforma para
          contenido ilegal o que vulnere derechos de terceros.
        </p>
      </section>
      <section>
        <h2>7. Ley aplicable</h2>
        <p>Estos términos se rigen por las leyes de la República de Chile.</p>
      </section>
    </LegalPage>
  );
}
