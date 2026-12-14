import "server-only";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";

/**
 * Límite de intentos BÁSICO, en la memoria del servidor.
 *
 * Sirve para frenar abusos simples (alguien probando códigos o recargando
 * una página miles de veces). Limitaciones conocidas:
 *   - Cada instancia del servidor tiene su propio contador (en Vercel puede
 *     haber varias), y se reinicia al desplegar.
 * Para producción conviene sumar un límite compartido (por ejemplo Upstash
 * Redis o el firewall de Vercel). La base de datos tiene además sus propios
 * bloqueos (p. ej. 5 códigos de activación fallidos = 30 minutos).
 */
type Bucket = { count: number; resetAt: number };
const buckets = new Map<string, Bucket>();
const MAX_KEYS = 10_000;

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    if (buckets.size >= MAX_KEYS) {
      for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
      if (buckets.size >= MAX_KEYS) buckets.clear();
    }
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count += 1;
  return bucket.count <= limit;
}

/** IP de quien visita (la entrega Vercel o el proxy). Nunca se guarda tal cual. */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const forwarded = h.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]!.trim();
  return h.get("x-real-ip")?.trim() || "desconocida";
}

/**
 * HMAC-SHA256 de la IP con una sal secreta (SCAN_IP_SALT). Permite contar
 * visitas únicas y frenar abusos sin guardar la IP real.
 * Devuelve null si no hay sal configurada (entonces no se guarda nada).
 */
export function hashIp(ip: string): string | null {
  const salt = process.env.SCAN_IP_SALT;
  if (!salt || salt.length < 16) return null;
  return createHmac("sha256", salt).update(ip).digest("hex");
}
