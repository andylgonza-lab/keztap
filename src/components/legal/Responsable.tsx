import { brand } from "@/config/brand";

/**
 * Nombre, RUT y domicilio del responsable, leídos de brand.ts (variables de
 * entorno). Si faltan, se indica que están por completar.
 */
export function Responsable() {
  const datos = [brand.titular, brand.rut && `RUT ${brand.rut}`, brand.domicilio].filter(Boolean);
  if (datos.length === 0) {
    return <>[Nombre, RUT y domicilio del responsable: por completar antes de vender]</>;
  }
  return <>{datos.join(", ")}</>;
}
