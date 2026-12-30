"use client";

import { VehicleDocsView } from "@/components/profile/VehicleDocsView";
import { demoVehiculo } from "@/lib/conductor";

/**
 * Ejemplo de conductor para el hero. Va en el navegador porque las fechas de
 * vencimiento del ejemplo se calculan con la fecha de hoy (no se pueden
 * prerenderizar). Solo se muestra después del primer cambio del carrusel.
 */
export function HeroConductor() {
  return <VehicleDocsView data={demoVehiculo()} demo compact />;
}
