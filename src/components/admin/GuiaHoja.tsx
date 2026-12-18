import { brand } from "@/config/brand";

/**
 * Guía del administrador, para imprimir en A4: el camino completo desde el
 * lote hasta la entrega. Escrita de forma general para que siga sirviendo
 * aunque cambien detalles de las pantallas.
 */
type Paso = { titulo: string; texto: string; ojo?: string };

const antes: Paso[] = [
  {
    titulo: "Crea el lote",
    texto: "Panel → ① Crear lote. Elige el tipo de tarjeta y la cantidad. Aparece la lista de chips por grabar.",
  },
  {
    titulo: "Graba cada chip",
    texto: "Escanea el código de la fila con la cámara y copia el enlace. En NFC Tools: Escribir → Añadir un registro → URL/URI, pega y acerca el chip. Marca «Ya lo grabé».",
    ojo: "Nunca uses «Bloquear la etiqueta»: el chip ya no se podría cambiar.",
  },
  {
    titulo: "Prueba y guarda",
    texto: "Acerca cada chip a tu celular: debe decir «Esta tarjeta todavía no está lista». Guárdalo en bodega con su número.",
  },
];

const venta: Paso[] = [
  {
    titulo: "Atiende y cobra",
    texto: "Por WhatsApp: ayuda a elegir, confirma el precio y cómo se entrega. Prepara el pedido solo cuando el pago esté confirmado.",
  },
  {
    titulo: "Registra la venta",
    texto: "Panel → ② Ventas → Registrar venta. Anota nombre y celular, el producto y, en «Tarjetas que entregas», el enlace de cada tarjeta que le darás.",
  },
  {
    titulo: "Crea el instructivo",
    texto: "En la venta → Crear instructivo. Guárdalo en PDF o imprímelo, y mándalo por WhatsApp. Trae el código para dejarla lista.",
    ojo: "Si lo creas de nuevo, el anterior deja de servir.",
  },
  {
    titulo: "Prepara el pedido",
    texto: "Junta la tarjeta y su instructivo impreso. En la venta, toca «Marcar lista para entregar». Plazo: 2 días hábiles desde el pago.",
  },
  {
    titulo: "Entrega",
    texto: "Entrégalo en mano y muéstrale en un minuto: acerca la tarjeta a su celular y sigue el instructivo. Toca «Marcar como entregada».",
  },
];

const despues: Paso[] = [
  {
    titulo: "Revisa que quedó lista",
    texto: "En la venta, cada tarjeta debe decir «Lista». Si en unos días no, escríbele y ofrécele ayuda.",
  },
];

const problemas = [
  ["Perdió el código", "Abre la venta y crea el instructivo de nuevo."],
  ["Perdió la tarjeta", "Que la marque como perdida en su espacio, o tú la pausas en «Tarjetas»."],
  ["Se arrepiente (10 días)", "En la venta, toca «Cancelar venta»: las tarjetas sin usar vuelven a bodega. Devuelve el dinero."],
  ["La tarjeta falla", "Garantía de 6 meses: cambio, reparación o devolución, a elección del cliente."],
] as const;

export function GuiaHoja() {
  return (
    <article className="hoja-guia mx-auto w-full max-w-[210mm] rounded-2xl border border-border bg-white p-8 text-[#0a0a0a] shadow-sm print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
      <header className="flex items-end justify-between gap-4 border-b-2 border-[#0a0a0a] pb-3">
        <div>
          <p className="font-display text-2xl font-extrabold tracking-tight">{brand.name.toLowerCase()}</p>
          <h2 className="font-display text-lg font-bold">Del pedido a la entrega: paso a paso</h2>
        </div>
        <p className="text-right text-[10px] text-[#4b5563]">Guía del administrador · Marca cada paso ☐</p>
      </header>

      <Bloque titulo="Antes de vender (una vez por lote)" pasos={antes} desde={1} />
      <Bloque titulo="Con cada venta" pasos={venta} desde={antes.length + 1} />
      <Bloque titulo="Después de la entrega" pasos={despues} desde={antes.length + venta.length + 1} />

      <section className="mt-4">
        <h3 className="text-[11px] font-bold tracking-wide text-[#4b5563] uppercase">Si algo pasa</h3>
        <dl className="mt-1.5 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11.5px] leading-snug">
          {problemas.map(([q, a]) => (
            <div key={q}>
              <dt className="font-semibold">{q}</dt>
              <dd className="text-[#374151]">{a}</dd>
            </div>
          ))}
        </dl>
      </section>

      <p className="mt-4 rounded-lg bg-[#0a0a0a] px-3 py-2 text-[11px] leading-snug text-white">
        <strong>Nunca:</strong> bloquear un chip · mandar un código a otra persona que no sea el cliente · compartir tu
        acceso al panel · prometer GPS o validez legal de los documentos.
      </p>
    </article>
  );
}

function Bloque({ titulo, pasos, desde }: { titulo: string; pasos: Paso[]; desde: number }) {
  return (
    <section className="mt-4">
      <h3 className="text-[11px] font-bold tracking-wide text-[#4b5563] uppercase">{titulo}</h3>
      <ol className="mt-1.5 space-y-2">
        {pasos.map((p, i) => (
          <li key={p.titulo} className="flex gap-3">
            <span aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 rounded border-[1.5px] border-[#0a0a0a]" />
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#0a0a0a] text-xs font-bold text-white">
              {desde + i}
            </span>
            <div className="min-w-0 text-[12px] leading-snug">
              <p className="font-bold">{p.titulo}</p>
              <p className="text-[#374151]">{p.texto}</p>
              {p.ojo && <p className="mt-0.5 font-semibold text-[#b91c1c]">⚠ {p.ojo}</p>}
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
