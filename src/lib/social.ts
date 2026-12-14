/**
 * Redes sociales que se pueden mostrar en la tarjeta.
 * La persona escribe su usuario (@ejemplo) o pega el enlace completo;
 * guardamos siempre un enlace https a la red correcta.
 */
export const socialNetworks = [
  { id: "instagram", label: "Instagram", base: "https://instagram.com/", hosts: ["instagram.com"] },
  { id: "facebook", label: "Facebook", base: "https://facebook.com/", hosts: ["facebook.com", "fb.com"] },
  { id: "linkedin", label: "LinkedIn", base: "https://www.linkedin.com/in/", hosts: ["linkedin.com"] },
  { id: "tiktok", label: "TikTok", base: "https://www.tiktok.com/@", hosts: ["tiktok.com"] },
  { id: "x", label: "X (Twitter)", base: "https://x.com/", hosts: ["x.com", "twitter.com"] },
  { id: "youtube", label: "YouTube", base: "https://www.youtube.com/@", hosts: ["youtube.com", "youtu.be"] },
] as const;

export type SocialId = (typeof socialNetworks)[number]["id"];
export type SocialLink = { red: SocialId; url: string };

export function getNetwork(id: string) {
  return socialNetworks.find((n) => n.id === id);
}

function hostMatches(host: string, hosts: readonly string[]) {
  const h = host.toLowerCase().replace(/^www\.|^m\./, "");
  return hosts.some((x) => h === x || h.endsWith(`.${x}`));
}

/**
 * Convierte lo que escribió la persona en un enlace https.
 * Devuelve null si está vacío y "invalido" si no se pudo entender.
 */
export function toSocialUrl(id: SocialId, input: string): string | null | "invalido" {
  const value = input.trim();
  if (!value) return null;
  const net = getNetwork(id)!;
  if (/^https?:\/\//i.test(value) || /^[\w.-]+\.(com|be)\//i.test(value)) {
    try {
      const url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
      if (!hostMatches(url.hostname, net.hosts)) return "invalido";
      url.protocol = "https:";
      const out = url.toString();
      return out.length <= 200 ? out : "invalido";
    } catch {
      return "invalido";
    }
  }
  const user = value.replace(/^@/, "");
  if (!/^[A-Za-z0-9._-]{1,60}$/.test(user)) return "invalido";
  return `${net.base}${user}`;
}

/** Texto corto para mostrar el enlace: "@usuario" si se puede. */
export function socialHandle(url: string): string {
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop() ?? "";
    return last ? `@${last.replace(/^@/, "")}` : u.hostname;
  } catch {
    return url;
  }
}

/** Para precargar el formulario: muestra el usuario en vez del enlace. */
export function socialInputValue(id: SocialId, url: string): string {
  const net = getNetwork(id);
  if (net && url.startsWith(net.base)) return url.slice(net.base.length);
  return url;
}
