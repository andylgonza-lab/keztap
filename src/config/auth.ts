/**
 * Formas de entrar a "tu espacio".
 *
 * - google:    botón "Continuar con Google" (la forma principal).
 * - emailCode: opción secundaria, "Entrar con un código por correo", para
 *              quien no tiene cuenta de Google (muchas personas con iPhone
 *              o adultos mayores). Para dejar SOLO Google, cámbialo a false.
 */
export const authMethods = {
  google: true,
  emailCode: true,
} as const;
