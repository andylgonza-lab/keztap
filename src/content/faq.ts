/**
 * Preguntas frecuentes, con las palabras que usaría la gente (CLAUDE.md §5.7).
 * Regla: no prometer nada que no podamos cumplir
 * (sin GPS, sin validez legal garantizada, sin almacenamiento "eterno").
 * Aquí sí se puede nombrar "NFC", siempre explicado.
 */
export type GrupoFaq = "usar" | "datos" | "productos";

/** Grupos en que se muestran (en ese orden), para que no ocupen tanto espacio. */
export const gruposFaq: { key: GrupoFaq; titulo: string }[] = [
  { key: "usar", titulo: "Comprar y usar" },
  { key: "datos", titulo: "Tus datos y tu privacidad" },
  { key: "productos", titulo: "Conductor y Recuerdos" },
];

export const faqs: { grupo: GrupoFaq; q: string; a: string }[] = [
  {
    grupo: "usar",
    q: "¿Tengo que instalar algo?",
    a: "No. Quien recibe tu tarjeta solo acerca el celular. Funciona con la mayoría de los celulares actuales, iPhone y Android.",
  },
  {
    grupo: "usar",
    q: "¿Y si un celular no la lee al acercarlo?",
    a: "Cada tarjeta y pulsera trae también un código para escanear con la cámara. Lo de acercar el celular se llama NFC: es lo mismo que usas cuando pagas acercando el teléfono. Algunos celulares lo traen apagado o no lo tienen, y para eso está el código.",
  },
  {
    grupo: "usar",
    q: "¿Y si cambio de número o de trabajo?",
    a: "Cambias tus datos en tu espacio y tu tarjeta se actualiza sola. No necesitas comprar otra.",
  },
  {
    grupo: "usar",
    q: "¿Qué pasa si pierdo mi tarjeta o pulsera?",
    a: "Entras a tu espacio y la marcas como perdida: tus datos dejan de mostrarse al instante. Si no puedes entrar, nos escribes y lo hacemos por ti. Si la encuentras, la vuelves a activar desde tu espacio.",
  },
  {
    grupo: "usar",
    q: "Si la pierdo, ¿puedo pedir otra con mis mismos datos?",
    a: "Próximamente. Estamos preparando la reposición: te entregaremos una nueva con todo lo que ya tenías, sin volver a llenar nada.",
  },
  {
    grupo: "usar",
    q: "¿Necesita pilas o cargarse?",
    a: "No, nunca. Funciona con la energía del celular que se acerca.",
  },
  {
    grupo: "datos",
    q: "¿La pulsera muestra dónde estoy?",
    a: "No, la pulsera no tiene GPS. Pero quien te encuentre puede escribirle a tus contactos por WhatsApp con un toque y, con otro toque, agregar su ubicación al mensaje. Así tu familia sabe dónde estás. Esa ubicación no la guardamos.",
  },
  {
    grupo: "datos",
    q: "¿La placa de mi mascota dice dónde está?",
    a: "No, la placa tampoco tiene GPS. Pero quien encuentre a tu mascota puede escribirte por WhatsApp con un toque y, con otro toque, agregar su ubicación al mensaje. Así sabes dónde está. Nunca mostramos tu dirección.",
  },
  {
    grupo: "datos",
    q: "¿Mis datos están seguros?",
    a: "Tú eliges qué se ve y los datos delicados van protegidos. El detalle está en nuestra política de privacidad, explicada en palabras simples.",
  },
  {
    grupo: "datos",
    q: "¿Quién puede ver mis datos de salud?",
    a: "Solo quien acerque su celular a tu pulsera, y solo los datos que tú marques. Antes de guardarlos te pedimos tu permiso, y puedes retirarlo cuando quieras.",
  },
  {
    grupo: "productos",
    q: "¿La tarjeta de conductor reemplaza mis documentos?",
    a: "No. Guarda una copia de tus documentos para tenerlos ordenados y a mano. El permiso de circulación, el SOAP y la revisión técnica traen un código QR que quien fiscaliza puede revisar, pero no podemos asegurar que te acepten la copia en un control: lleva siempre los originales que exige la ley. La licencia digital solo vale desde la app oficial Licencia Digital.",
  },
  {
    grupo: "productos",
    q: "¿Qué diferencia hay entre Recuerdos Básico y Premium?",
    a: "El Básico tiene 100 MB para fotos, audios y textos, y guarda tus chats de WhatsApp solo con su texto. El Premium tiene 250 MB y guarda el chat completo: con sus fotos, stickers y notas de voz, como lo ves en WhatsApp. Los videos no se guardan en ninguno. Si empiezas con el Básico, después puedes pasarte al Premium sin perder nada.",
  },
  {
    grupo: "productos",
    q: "¿Por cuánto tiempo se guardan mis recuerdos?",
    a: "La compra incluye 3 años desde que dejas lista tu tarjeta. Después puedes renovarlo año a año por $9.990, sea Básico o Premium: un monto simbólico que cubre lo que cuesta guardar tus archivos. Te avisamos en tu espacio 2 meses antes. Si no se renueva, deja de mostrarse, pero guardamos tus archivos 90 días más para que los descargues. Y cuando quieras, puedes bajar una copia de todo con un botón.",
  },
  {
    grupo: "productos",
    q: "Tengo los latidos de mi bebé en un video, ¿cómo los guardo?",
    a: "Recuerdos guarda fotos y audios, pero no videos. Puedes pasar el video a audio con una app gratuita, o grabar el sonido con la grabadora de tu celular mientras lo reproduces. Si se te complica, escríbenos por WhatsApp y te ayudamos.",
  },
  {
    grupo: "usar",
    q: "¿Dónde entregan? ¿Hacen envíos?",
    a: "Por ahora te la entregamos en mano. En Los Álamos y alrededores es gratis. En Cañete, Curanilahue, Lebu y Arauco coordinamos contigo el día, el lugar y el costo. Todavía no enviamos a otras ciudades, pero muy pronto. Tu pedido queda listo en 2 días hábiles.",
  },
];
