/**
 * Preguntas frecuentes. Regla: no prometer nada que no podamos cumplir
 * (sin GPS, sin validez legal garantizada, sin almacenamiento "eterno").
 */
export const faqs: { q: string; a: string }[] = [
  {
    q: "¿Necesito descargar una aplicación?",
    a: "No. Ni tú ni la persona que escanea necesitan instalar nada. Tu perfil se abre en el navegador del celular.",
  },
  {
    q: "¿Funciona con cualquier celular?",
    a: "La mayoría de los celulares modernos, Android y iPhone, leen NFC con solo acercarlos. Si algún equipo no tiene NFC o lo tiene desactivado, se puede escanear el código QR con la cámara.",
  },
  {
    q: "¿Tiene batería o GPS?",
    a: "No tiene batería: el chip funciona con la energía del celular que lo lee, así que no se carga nunca. Tampoco tiene GPS, por lo que no sirve para ubicar a una persona en un mapa.",
  },
  {
    q: "¿Puedo cambiar mis datos después?",
    a: "Sí, todas las veces que quieras, desde tu panel. El chip no se vuelve a grabar: lo que cambia es la información a la que apunta.",
  },
  {
    q: "¿Qué pasa si pierdo mi tarjeta o pulsera?",
    a: "Desde tu panel puedes marcarla como perdida y deja de mostrar tus datos de inmediato. Después puedes pedir un reemplazo.",
  },
  {
    q: "¿La tarjeta de conductor reemplaza mis documentos?",
    a: "No. Es una copia digital de respaldo para tener tus documentos ordenados y a mano. No garantizamos que sea aceptada en una fiscalización: lleva siempre los documentos originales que exige la ley.",
  },
  {
    q: "¿Cuánto tiempo se guardan los recuerdos?",
    a: "Mientras tu plan esté activo. Antes del lanzamiento publicaremos las condiciones exactas de almacenamiento y cómo descargar una copia de tus archivos en cualquier momento.",
  },
  {
    q: "¿Quién puede ver mis datos de salud?",
    a: "Solo los datos que tú marques como visibles, y solo quien escanee tu pulsera. Para guardarlos te pediremos tu consentimiento expreso, y puedes retirarlo cuando quieras.",
  },
  {
    q: "¿Hacen envíos a regiones?",
    a: "Sí, enviamos a todo Chile. El costo y el plazo de despacho se informan antes de confirmar la compra.",
  },
];
