import { brand } from "@/config/brand";

/**
 * Texto de la autorización para datos de salud (Ley 21.719).
 * Debe coincidir con la página /consentimiento (versión en config/legal.ts).
 */
export function textoConsentimientoSos(para: "mi" | "otra"): string {
  const usar =
    "a guardar los datos de salud que escriba aquí y a mostrar solo los que yo marque como visibles a quien acerque su celular a la pulsera o escanee su código, para ayudar en una emergencia. Entiendo que puedo cambiarlos o retirar esta autorización cuando quiera, y que al retirarla se borran los datos de salud.";
  return para === "mi"
    ? `Autorizo a ${brand.name} ${usar}`
    : `Declaro que soy madre, padre, tutor o representante de la persona que usará la pulsera, o que cuento con su autorización, y autorizo a ${brand.name} ${usar}`;
}
