import { legalVersions } from "@/config/legal";
import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { brand } from "@/config/brand";
import { formatCLP } from "@/lib/format";
import { RENOVACION_ANUAL } from "@/lib/recuerdos";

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
          pagar.
        </p>
        <p>
          Entregas: por ahora solo se hacen entregas en mano. En Los Álamos y alrededores, la
          entrega no tiene costo. En Cañete, Curanilahue, Lebu y Arauco, la entrega se hace en el
          día, lugar y costo que se acuerden con el cliente. Por el momento no se realizan envíos a
          otras comunas. El pedido queda listo para entregar dentro de 2 días hábiles desde que se
          confirma el pago.
        </p>
        <p>
          {/* TODO: IVA, derecho a retracto (Ley 19.496) */}[Condiciones de cambios, devoluciones y
          derecho a retracto por completar.]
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
          Cada recuerdo tiene un espacio de 100 MB en el plan Básico o de 250 MB en el plan Premium,
          para fotos, audios, textos y conversaciones de WhatsApp exportadas. En el plan Básico las
          conversaciones se guardan solo con su texto; en el Premium, también con sus fotos, stickers y
          audios. Los videos no se guardan. La compra incluye 3 años de alojamiento, contados desde que se deja lista la
          tarjeta. Después se puede renovar año a año por {formatCLP(RENOVACION_ANUAL)}, en ambos planes, un monto simbólico que cubre
          los costos de servidor y almacenamiento. Avisamos en tu espacio desde 60 días antes del vencimiento. Si no
          se renueva, el recuerdo deja de mostrarse y los archivos se conservan 90 días más para que
          puedas renovarlo o descargar una copia; después se eliminan. En cualquier momento puedes
          descargar una copia de todo desde tu espacio. Solo debes subir contenido sobre el que tengas
          derecho, y es tu responsabilidad contar con el permiso de las personas que aparecen en él.
          [Aviso en caso de cierre del servicio por definir.]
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
