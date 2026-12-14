/**
 * Perfiles de DEMOSTRACIÓN. Todos los datos son FICTICIOS:
 * nombres inventados, teléfonos y correos que no existen.
 */
export const demoCard = {
  nombre: "Camila Rojas",
  cargo: "Arquitecta",
  empresa: "Estudio Ejemplo",
  bio: "Diseño de viviendas y oficinas en Santiago y regiones.",
  telefono: "+56 9 0000 0000",
  whatsapp: "56900000000",
  email: "camila@ejemplo.cl",
  sitioWeb: "https://ejemplo.cl",
  redes: [
    { red: "Instagram", usuario: "@estudio.ejemplo" },
    { red: "LinkedIn", usuario: "camila-rojas-ejemplo" },
  ],
  iniciales: "CR",
} as const;

export const demoSos = {
  nombre: "Luis Pérez",
  edad: 78,
  grupoSanguineo: "O+",
  alergias: "Penicilina",
  condiciones: "Diabetes tipo 2. Puede desorientarse.",
  medicamentos: "Metformina",
  contactos: [
    { nombre: "María Pérez", relacion: "Hija", telefono: "+56 9 0000 0001" },
    { nombre: "Jorge Pérez", relacion: "Hijo", telefono: "+56 9 0000 0002" },
  ],
} as const;

/** Genera una vCard (formato estándar de contacto) para "Guardar contacto". */
export function buildVCard(c: typeof demoCard): string {
  const [nombre, ...apellidos] = c.nombre.split(" ");
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${apellidos.join(" ")};${nombre};;;`,
    `FN:${c.nombre}`,
    `ORG:${c.empresa}`,
    `TITLE:${c.cargo}`,
    `TEL;TYPE=CELL:${c.telefono.replace(/\s/g, "")}`,
    `EMAIL:${c.email}`,
    `URL:${c.sitioWeb}`,
    `NOTE:Contacto de demostración (datos ficticios)`,
    "END:VCARD",
  ].join("\r\n");
}
