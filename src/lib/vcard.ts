/**
 * vCard 3.0 (formato estándar de contacto) para "Guardar contacto".
 * Escapa los caracteres especiales para que nadie pueda inyectar campos.
 */
export type VCardData = {
  nombre: string;
  cargo?: string | null;
  empresa?: string | null;
  telefono?: string | null;
  email?: string | null;
  sitioWeb?: string | null;
  nota?: string | null;
};

function esc(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/[,;]/g, (m) => `\\${m}`);
}

export function buildVCard(c: VCardData): string {
  const [nombre, ...apellidos] = c.nombre.trim().split(/\s+/);
  const lines = [
    "BEGIN:VCARD",
    "VERSION:3.0",
    `N:${esc(apellidos.join(" "))};${esc(nombre ?? "")};;;`,
    `FN:${esc(c.nombre)}`,
  ];
  if (c.empresa) lines.push(`ORG:${esc(c.empresa)}`);
  if (c.cargo) lines.push(`TITLE:${esc(c.cargo)}`);
  if (c.telefono) lines.push(`TEL;TYPE=CELL:${c.telefono.replace(/[^\d+]/g, "")}`);
  if (c.email) lines.push(`EMAIL:${esc(c.email)}`);
  if (c.sitioWeb) lines.push(`URL:${esc(c.sitioWeb)}`);
  if (c.nota) lines.push(`NOTE:${esc(c.nota)}`);
  lines.push("END:VCARD");
  return lines.join("\r\n");
}
