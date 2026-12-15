/**
 * Preguntas frecuentes, con las palabras que usaría la gente (CLAUDE.md §5.7).
 * Regla: no prometer nada que no podamos cumplir
 * (sin GPS, sin validez legal garantizada, sin almacenamiento "eterno").
 * Aquí sí se puede nombrar "NFC", siempre explicado.
 */
export const faqs: { q: string; a: string }[] = [
  {
    q: "¿Tengo que instalar algo?",
    a: "No. Quien recibe tu tarjeta solo acerca el celular. Funciona con la mayoría de los celulares actuales, iPhone y Android.",
  },
  {
    q: "¿Y si un celular no la lee al acercarlo?",
    a: "Cada tarjeta y pulsera trae también un código para escanear con la cámara. Lo de acercar el celular se llama NFC: es lo mismo que usas cuando pagas acercando el teléfono. Algunos celulares lo traen apagado o no lo tienen, y para eso está el código.",
  },
  {
    q: "¿Y si cambio de número o de trabajo?",
    a: "Cambias tus datos en tu espacio y tu tarjeta se actualiza sola. No necesitas comprar otra.",
  },
  {
    q: "¿Qué pasa si pierdo mi tarjeta o pulsera?",
    a: "Nos escribes y la desactivamos para que nadie la use. Después, si quieres, te enviamos otra.",
  },
  {
    q: "¿Necesita pilas o cargarse?",
    a: "No, nunca. Funciona con la energía del celular que se acerca.",
  },
  {
    q: "¿La pulsera muestra dónde estoy?",
    a: "No. No tiene GPS. Solo permite que quien te encuentre sepa a quién llamar.",
  },
  {
    q: "¿La placa de mi mascota dice dónde está?",
    a: "No, tampoco tiene GPS. Pero quien la encuentre puede escribirte por WhatsApp con un toque y, si quiere, mandarte su ubicación desde su celular. Nunca mostramos tu dirección.",
  },
  {
    q: "¿Mis datos están seguros?",
    a: "Tú eliges qué se ve y los datos delicados van protegidos. El detalle está en nuestra política de privacidad, explicada en palabras simples.",
  },
  {
    q: "¿Quién puede ver mis datos de salud?",
    a: "Solo quien acerque su celular a tu pulsera, y solo los datos que tú marques. Antes de guardarlos te pedimos tu permiso, y puedes retirarlo cuando quieras.",
  },
  {
    q: "¿La tarjeta de conductor reemplaza mis documentos?",
    a: "No. Guarda una copia de tus documentos para tenerlos ordenados y a mano. El permiso de circulación, el SOAP y la revisión técnica traen un código QR que quien fiscaliza puede revisar, pero no podemos asegurar que te acepten la copia en un control: lleva siempre los originales que exige la ley. La licencia digital solo vale desde la app oficial Licencia Digital.",
  },
  {
    q: "¿Qué diferencia hay entre Recuerdos Básico y Premium?",
    a: "El Básico tiene 100 MB para fotos, audios y textos, y guarda tus chats de WhatsApp solo con su texto. El Premium tiene 250 MB y guarda el chat completo: con sus fotos, stickers y notas de voz, como lo ves en WhatsApp. Los videos no se guardan en ninguno. Si empiezas con el Básico, después puedes pasarte al Premium sin perder nada.",
  },
  {
    q: "¿Por cuánto tiempo se guardan mis recuerdos?",
    a: "La compra incluye 3 años desde que dejas lista tu tarjeta. Después puedes renovarlo año a año por $9.990, sea Básico o Premium: un monto simbólico que cubre lo que cuesta guardar tus archivos. Te avisamos en tu espacio 2 meses antes. Si no se renueva, deja de mostrarse, pero guardamos tus archivos 90 días más para que los descargues. Y cuando quieras, puedes bajar una copia de todo con un botón.",
  },
  {
    q: "¿Despachan a regiones?",
    a: "Todavía no. Por ahora te la entregamos en mano y coordinamos contigo por WhatsApp cuándo y dónde. Muy pronto haremos envíos a regiones.",
  },
];
