import { legalVersions } from "@/config/legal";
import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { Responsable } from "@/components/legal/Responsable";
import { brand } from "@/config/brand";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description: `Cómo ${brand.name} trata tus datos personales conforme a la Ley 21.719.`,
  alternates: { canonical: "/privacidad" },
};

const resumen = [
  "Guardamos solo lo necesario para que tu tarjeta, pulsera o placa funcione.",
  "Tú decides qué se ve en tu página. Lo que marcas como privado no se muestra.",
  "Tus datos de salud solo se guardan si das tu permiso, y puedes retirarlo cuando quieras.",
  "No vendemos ni regalamos tus datos a nadie.",
  `Puedes ver, corregir o borrar tus datos desde tu espacio, o escribiéndonos a ${brand.email}.`,
];

export default function PrivacidadPage() {
  const correo = (
    <a className="text-acc underline" href={`mailto:${brand.email}`}>
      {brand.email}
    </a>
  );

  return (
    <LegalPage title="Política de privacidad" version={legalVersions.privacidad} resumen={resumen}>
      <section>
        <h2>1. Responsable del tratamiento</h2>
        <p>
          El responsable de tus datos personales es <Responsable />, que opera bajo el nombre{" "}
          {brand.name}, con base en {brand.ciudad}, {brand.region}. Para cualquier tema sobre tus
          datos personales, escríbenos a {correo}.
        </p>
      </section>

      <section>
        <h2>2. Qué datos tratamos</h2>
        <ul>
          <li>
            <strong>Tu cuenta:</strong> tu correo electrónico y, si entras con Google, el nombre que
            Google nos entrega.
          </li>
          <li>
            <strong>Tu compra:</strong> nombre, teléfono, comuna y, si corresponde, el lugar de
            entrega.
          </li>
          <li>
            <strong>Lo que tú escribes o subes a tu página:</strong> tus datos de contacto y redes;
            los datos de tu mascota; los datos y documentos de tu vehículo; y las fotos, audios y
            conversaciones de tus recuerdos.
          </li>
          <li>
            <strong>Datos de salud:</strong> solo en la pulsera SOS y solo con tu consentimiento
            expreso (ver la <Link className="text-acc underline" href="/consentimiento">página de consentimiento</Link>).
          </li>
          <li>
            <strong>Registro de escaneos:</strong> la fecha y hora, qué tarjeta se escaneó y un código
            irreversible derivado de la dirección IP. No guardamos la IP real.
          </li>
        </ul>
        <p>
          Si alguien encuentra a tu mascota o a la persona que usa la pulsera, puede escribirte por
          WhatsApp y agregar su ubicación al mensaje. Ese mensaje va directo a tu WhatsApp: nosotros no
          recibimos ni guardamos esa ubicación.
        </p>
      </section>

      <section>
        <h2>3. Para qué los usamos y con qué base legal</h2>
        <ul>
          <li>Prestar el servicio que contrataste y mostrar tu página (ejecución del contrato).</li>
          <li>Coordinar el pago y la entrega de tu compra (ejecución del contrato).</li>
          <li>Cumplir obligaciones legales, como las tributarias (obligación legal).</li>
          <li>Mostrar datos de salud en tu pulsera SOS (consentimiento expreso y revocable).</li>
          <li>Proteger el servicio y prevenir abusos (interés legítimo).</li>
        </ul>
        <p>
          No vendemos, arrendamos ni cedemos tus datos a terceros con fines comerciales, y no los
          usamos para publicidad.
        </p>
      </section>

      <section>
        <h2>4. Quién ve tus datos</h2>
        <ul>
          <li>Lo que marcas como visible lo ve quien acerque su celular a tu tarjeta o escanee su código.</li>
          <li>Los documentos del vehículo y los recuerdos con clave solo se abren con tu clave.</li>
          <li>Lo que marcas como privado no se muestra a nadie.</li>
          <li>
            Nuestro equipo solo accede a tus datos cuando es necesario para darte soporte, cuando tú
            lo pides o cuando lo exige la ley.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Proveedores y transferencias internacionales</h2>
        <p>
          Para funcionar usamos proveedores externos. Algunos guardan datos fuera de Chile. Solo
          tratan los datos para prestarnos su servicio.
        </p>
        <ul>
          <li>
            <strong>Supabase:</strong> base de datos, archivos e inicio de sesión. Los datos se
            guardan en Brasil (São Paulo).
          </li>
          <li>
            <strong>Vercel:</strong> alojamiento del sitio web. Estados Unidos.
          </li>
          <li>
            <strong>Google:</strong> solo si eliges entrar con tu cuenta de Google. Estados Unidos.
          </li>
          <li>
            <strong>WhatsApp (Meta):</strong> las conversaciones que inicias con nosotros por
            WhatsApp. Se rigen también por las condiciones de WhatsApp.
          </li>
        </ul>
        <p>
          Cuando activemos los pagos en línea, agregaremos aquí a la empresa de pagos.
          [Por revisar con asesoría legal: garantías de cada proveedor para las transferencias
          internacionales.]
        </p>
      </section>

      <section>
        <h2>6. Cuánto tiempo los guardamos</h2>
        <ul>
          <li>Los datos de tu cuenta y de tu página: mientras tu cuenta esté activa, o hasta que los borres.</li>
          <li>
            Los recuerdos: durante su plazo de alojamiento. Si no se renueva, los archivos se guardan 90
            días más para que puedas renovarlo o descargar una copia, y después se eliminan.
          </li>
          <li>Los registros de escaneo: 12 meses.</li>
          <li>Los datos de tus compras: el tiempo que exige la ley tributaria.</li>
        </ul>
      </section>

      <section>
        <h2>7. Tus derechos</h2>
        <p>
          Conforme a la Ley 21.719, puedes pedir acceso a tus datos, rectificarlos, suprimirlos,
          oponerte a su tratamiento, pedir su portabilidad o su bloqueo, y retirar tu consentimiento
          en cualquier momento. Muchos cambios los puedes hacer tú mismo desde tu espacio. Para lo
          demás, escríbenos a {correo} y te responderemos dentro de los plazos que fija la ley.
        </p>
        <p>
          Si no quedas conforme con nuestra respuesta, puedes reclamar ante la Agencia de Protección
          de Datos Personales.
        </p>
      </section>

      <section>
        <h2>8. Cómo cuidamos tus datos</h2>
        <ul>
          <li>Cada persona solo puede ver y editar lo suyo.</li>
          <li>Las claves de conductor y de recuerdos se guardan de forma irreversible: ni nosotros podemos leerlas.</li>
          <li>Los documentos y recuerdos se guardan en un espacio privado y se abren con enlaces que vencen en pocos minutos.</li>
          <li>Las direcciones de tus páginas son aleatorias, para que nadie pueda adivinarlas.</li>
          <li>Si pierdes tu tarjeta, la marcas como perdida en tu espacio y deja de mostrarse.</li>
        </ul>
      </section>

      <section>
        <h2>9. Niños, niñas y personas a tu cuidado</h2>
        <p>
          Si la pulsera SOS o la página es para un menor de edad o para alguien que no puede dar su
          autorización, el consentimiento lo da su madre, padre, tutor o representante legal.
        </p>
      </section>

      <section>
        <h2>10. Cambios a esta política</h2>
        <p>
          Si cambiamos esta política, te avisaremos en tu espacio y, cuando corresponda, te pediremos
          que aceptes la nueva versión.
        </p>
      </section>
    </LegalPage>
  );
}
