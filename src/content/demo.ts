import type { CardData } from "@/lib/card";
import { assetPath } from "@/config/deploy";

/**
 * Perfiles de DEMOSTRACIÓN. Todos los datos son FICTICIOS:
 * nombres inventados, teléfonos y correos que no existen. Las fotos son de
 * bancos de imágenes de uso libre (Unsplash), en /public/ejemplos.
 */
export const demoCard: CardData = {
  nombre: "Camila Rojas",
  cargo: "Arquitecta",
  empresa: "Estudio Ejemplo",
  bio: "Diseño de viviendas y oficinas en Santiago y regiones.",
  telefono: "+56900000000",
  whatsapp: "56900000000",
  email: "camila@ejemplo.cl",
  sitioWeb: "https://ejemplo.cl",
  redes: [
    { red: "instagram", url: "https://instagram.com/estudio.ejemplo" },
    { red: "linkedin", url: "https://www.linkedin.com/in/camila-rojas-ejemplo" },
  ],
  avatarUrl: assetPath("/ejemplos/camila.webp"),
};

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
