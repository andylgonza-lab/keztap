/**
 * Valida a dónde volver después de ingresar. Solo rutas internas del
 * espacio del cliente o del panel de administración: evita que un enlace malicioso use el login para
 * mandar a la persona a otro sitio ("open redirect").
 */
export function safeNext(value: unknown, fallback = "/mi-espacio"): string {
  if (typeof value !== "string") return fallback;
  if (!/^\/(mi-espacio|admin)(?:[/?#]|$)/.test(value)) return fallback;
  if (value.startsWith("//") || value.includes("\\") || /[\r\n]/.test(value)) return fallback;
  return value.slice(0, 200);
}
