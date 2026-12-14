/**
 * Versión vigente de cada texto legal. Debe coincidir con la tabla
 * `legal_documents` de Supabase (ver supabase/seed.sql).
 *
 * Cuando cambie un texto: publica la nueva versión en la página, agrega la
 * fila en `legal_documents` y cambia la versión aquí. Las personas que ya
 * tienen cuenta verán un aviso para aceptar la versión nueva.
 */
export const legalVersions = {
  terminos: "borrador-1",
  privacidad: "borrador-1",
  consentimiento_salud: "borrador-1",
} as const;

export type LegalTipo = keyof typeof legalVersions;
