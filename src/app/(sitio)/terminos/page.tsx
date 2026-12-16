import { legalVersions } from "@/config/legal";
import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { Responsable } from "@/components/legal/Responsable";
import { brand } from "@/config/brand";
import { formatCLP } from "@/lib/format";
import { RENOVACION_ANUAL } from "@/lib/recuerdos";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: `Condiciones de compra y uso de los productos y la plataforma ${brand.name}.`,
  alternates: { canonical: "/terminos" },
};

const resumen = [
  "Compras una tarjeta, pulsera o placa, y con ella una página que tú manejas desde tu espacio.",
  "Por ahora entregamos en mano en Los Álamos y en las comunas cercanas.",
  "Tienes 10 días para arrepentirte desde que la recibes, y 6 meses de garantía si falla.",
  `Los Recuerdos incluyen 3 años. Después se renuevan por ${formatCLP(RENOVACION_ANUAL)} al año.`,
  "Los productos no tienen GPS y no reemplazan a los servicios de emergencia ni a tus documentos.",
];

export default function TerminosPage() {
  const correo = (
    <a className="text-acc underline" href={`mailto:${brand.email}`}>
      {brand.email}
    </a>
  );

  return (
    <LegalPage title="Términos y condiciones" version={legalVersions.terminos} resumen={resumen}>
      <section>
        <h2>1. Quiénes somos</h2>
        <p>
          {brand.name} es un emprendimiento de {brand.ciudad}, {brand.region}. El vendedor es{" "}
          <Responsable />. Contacto: {correo} o por WhatsApp, desde el botón del sitio.
        </p>
      </section>

      <section>
        <h2>2. El servicio</h2>
        <p>
          {brand.name} vende productos físicos con chip NFC (se leen al acercar un celular) y código
          QR (se leen con la cámara). Cada producto abre una página en línea que el cliente completa
          y cambia desde su espacio: tarjeta de presentación, pulsera SOS, placa para mascotas,
          tarjeta de conductor y recuerdos.
        </p>
        <p>
          Para dejar lista tu tarjeta necesitas crear una cuenta. Eres responsable de los datos que
          publicas y de mantener en secreto tus claves.
        </p>
      </section>

      <section>
        <h2>3. Precios y pago</h2>
        <p>
          Los precios se expresan en pesos chilenos y son los que aparecen en el sitio al momento de
          la compra. Por ahora, el pago se coordina contigo por WhatsApp. [Indicar si los precios
          incluyen IVA, según la situación tributaria del vendedor.]
        </p>
      </section>

      <section>
        <h2>4. Entregas</h2>
        <p>
          Por ahora solo se hacen entregas en mano. En Los Álamos y alrededores, la entrega no tiene
          costo. En Cañete, Curanilahue, Lebu y Arauco, la entrega se hace en el día, lugar y costo
          que se acuerden con el cliente. Por el momento no se realizan envíos a otras comunas. El
          pedido queda listo para entregar dentro de 2 días hábiles desde que se confirma el pago.
        </p>
      </section>

      <section>
        <h2>5. Derecho a retracto</h2>
        <p>
          Conforme a la Ley 19.496, puedes arrepentirte de tu compra dentro de 10 días desde que
          recibes el producto, sin dar explicaciones. Para hacerlo, avísanos por WhatsApp o a{" "}
          {correo} y devuélvenos el producto sin daños causados por mal uso.
        </p>
        <p>
          Te devolvemos lo que pagaste lo antes posible y, en todo caso, dentro de 45 días desde tu
          aviso. Al devolver el producto, lo desactivamos y borramos los datos de su página. Este
          derecho aplica salvo las excepciones que establece la ley.
        </p>
      </section>

      <section>
        <h2>6. Garantía</h2>
        <p>
          Todos los productos tienen 6 meses de garantía legal, contados desde que los recibes. Si
          dentro de ese plazo el producto falla por un defecto de fabricación (por ejemplo, el chip o
          el código dejan de leerse sin que se haya dañado), tú eliges entre el cambio, la reparación
          o la devolución de lo pagado.
        </p>
        <p>
          La garantía no cubre el desgaste normal por uso, ni los daños por golpes, cortes, dobleces,
          calor extremo o mal uso, ni la pérdida o el robo del producto.
        </p>
      </section>

      <section>
        <h2>7. Pérdida o robo</h2>
        <p>
          Si pierdes tu tarjeta, pulsera o placa, márcala como perdida desde tu espacio y dejará de
          mostrar tu página. Si la encuentras, la reactivas desde ahí mismo. También puedes escribirnos
          y la desactivamos por ti. Pronto podrás pedir una nueva con tus mismos datos.
        </p>
      </section>

      <section>
        <h2>8. Recuerdos y almacenamiento</h2>
        <p>
          Cada recuerdo tiene un espacio de 100 MB en el plan Básico o de 250 MB en el plan Premium,
          para fotos, audios, textos y conversaciones de WhatsApp exportadas. En el plan Básico las
          conversaciones se guardan solo con su texto; en el Premium, también con sus fotos, stickers
          y audios. Los videos no se guardan.
        </p>
        <p>
          La compra incluye 3 años de alojamiento, contados desde que se deja lista la tarjeta.
          Después se puede renovar año a año por {formatCLP(RENOVACION_ANUAL)}, en ambos planes, un
          monto simbólico que cubre los costos de servidor y almacenamiento. Avisamos en tu espacio
          desde 60 días antes del vencimiento. Si no se renueva, el recuerdo deja de mostrarse y los
          archivos se conservan 90 días más para que puedas renovarlo o descargar una copia; después
          se eliminan. En cualquier momento puedes descargar una copia de todo desde tu espacio.
        </p>
        <p>
          Solo debes subir contenido sobre el que tengas derecho, y es tu responsabilidad contar con
          el permiso de las personas que aparecen en él.
        </p>
      </section>

      <section>
        <h2>9. Si el servicio deja de funcionar</h2>
        <p>
          Si algún día {brand.name} deja de prestar el servicio, te avisaremos con al menos 90 días de
          anticipación, por correo y en tu espacio. En ese plazo podrás descargar una copia de tus
          recuerdos y de tus datos. Después, los datos se eliminarán y las páginas dejarán de
          mostrarse. [Por revisar con asesoría legal: devolución proporcional del tiempo de
          alojamiento pagado y no usado.]
        </p>
      </section>

      <section>
        <h2>10. Limitaciones importantes</h2>
        <ul>
          <li>Los productos no tienen GPS ni permiten ubicar a una persona o mascota.</li>
          <li>
            La pulsera SOS no reemplaza a los servicios de emergencia. Ante una emergencia, llama al
            131 (SAMU), 132 (Bomberos) o 133 (Carabineros).
          </li>
          <li>
            La tarjeta de conductor es una copia digital de respaldo. No garantizamos su aceptación
            en fiscalizaciones: el titular debe portar los documentos originales que exige la ley.
          </li>
          <li>
            Para abrir la página, el celular que se acerca necesita NFC o cámara, y conexión a
            internet.
          </li>
        </ul>
      </section>

      <section>
        <h2>11. Uso aceptable</h2>
        <p>
          No puedes usar {brand.name} para publicar contenido ilegal, engañoso o que vulnere derechos
          de otras personas. Si eso ocurre, podemos suspender la página afectada.
        </p>
      </section>

      <section>
        <h2>12. Tus datos personales</h2>
        <p>
          El tratamiento de tus datos se explica en la{" "}
          <Link className="text-acc underline" href="/privacidad">
            política de privacidad
          </Link>
          .
        </p>
      </section>

      <section>
        <h2>13. Cambios a estos términos</h2>
        <p>
          Si cambiamos estos términos, te avisaremos en tu espacio y, cuando corresponda, te
          pediremos que aceptes la nueva versión. Los cambios no afectan las compras ya hechas.
        </p>
      </section>

      <section>
        <h2>14. Ley aplicable y reclamos</h2>
        <p>
          Estos términos se rigen por las leyes de la República de Chile. Si tienes un problema,
          escríbenos primero y buscaremos una solución. También puedes acudir al Servicio Nacional
          del Consumidor (sernac.cl).
        </p>
      </section>
    </LegalPage>
  );
}
