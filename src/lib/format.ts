const clp = new Intl.NumberFormat("es-CL", {
  style: "currency",
  currency: "CLP",
  maximumFractionDigits: 0,
});

/** Formatea un monto entero en pesos chilenos: 24990 → "$24.990". */
export function formatCLP(amount: number): string {
  return clp.format(amount);
}
