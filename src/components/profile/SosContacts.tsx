"use client";

import { MapPin, MessageCircle, PhoneCall } from "lucide-react";
import { useState } from "react";
import { brand } from "@/config/brand";
import { formatPhone, phoneDigits } from "@/lib/phone";
import type { SosData } from "@/lib/sos";

type Estado = "nada" | "buscando" | "lista" | "error";

/**
 * Contactos de emergencia con botones reales (llamar y WhatsApp).
 * La pulsera NO tiene GPS: si quien ayuda quiere, puede agregar SU
 * ubicación al mensaje de WhatsApp. Nada se guarda en Keztap.
 */
export function SosContacts({
  contactos,
  nombre,
  alerta = false,
  objeto = "pulsera",
}: {
  contactos: SosData["contactos"];
  nombre?: string;
  /** true si la familia la está buscando (rojo); si no, tono de calma. */
  alerta?: boolean;
  /** pulsera SOS (verde azulado) o placa de mascota (violeta). */
  objeto?: "pulsera" | "placa";
}) {
  const calma = objeto === "placa" ? "border-mascota/40 bg-mascota/10" : "border-calma/40 bg-calma/10";
  const boton = alerta ? "bg-danger" : objeto === "placa" ? "bg-mascota" : "bg-calma";
  const [estado, setEstado] = useState<Estado>("nada");
  const [mapa, setMapa] = useState<string | null>(null);

  function pedirUbicacion() {
    if (!("geolocation" in navigator)) {
      setEstado("error");
      return;
    }
    setEstado("buscando");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        setMapa(`https://maps.google.com/?q=${latitude.toFixed(5)},${longitude.toFixed(5)}`);
        setEstado("lista");
      },
      () => setEstado("error"),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  const mensaje = (contacto: string) =>
    [
      objeto === "placa"
        ? `Hola ${contacto}, encontré a ${nombre ?? "tu mascota"} y vi tu número en su placa ${brand.name}.`
        : `Hola ${contacto}, encontré a ${nombre ?? "una persona"} y vi tu número en su pulsera ${brand.name}.`,
      mapa ? `Estoy aquí: ${mapa}` : null,
    ]
      .filter(Boolean)
      .join(" ");

  return (
    <div>
      <ul className="space-y-2">
        {contactos.map((c) => {
          const d = phoneDigits(c.telefono);
          return (
            <li key={`${c.nombre}-${d}`} className={`rounded-2xl border p-3 ${alerta ? "border-danger/40 bg-danger/10" : calma}`}>
              <p className="text-sm">
                <span className="font-semibold">{c.nombre}</span>
                {c.relacion && <span className="text-text-muted"> · {c.relacion}</span>}
                <span className="block text-text-muted">{formatPhone(c.telefono)}</span>
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <a
                  href={`tel:+${d}`}
                  className={`inline-flex h-12 items-center justify-center gap-2 rounded-xl ${boton} font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acc`}
                >
                  <PhoneCall className="h-4 w-4" aria-hidden="true" /> Llamar
                  <span className="sr-only">a {c.nombre}</span>
                </a>
                <a
                  href={`https://wa.me/${d}?text=${encodeURIComponent(mensaje(c.nombre))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-[1.5px] border-border bg-surface font-semibold"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" /> WhatsApp
                  <span className="sr-only">a {c.nombre} (se abre en otra pestaña)</span>
                </a>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-3 rounded-2xl border border-border bg-surface p-3 text-sm">
        {estado === "lista" ? (
          <p role="status" className="flex items-start gap-2">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            Listo: tu ubicación irá en el mensaje de WhatsApp. No la guardamos.
          </p>
        ) : (
          <>
            <button
              type="button"
              onClick={pedirUbicacion}
              disabled={estado === "buscando"}
              className="inline-flex items-center gap-2 font-semibold underline underline-offset-4 disabled:opacity-60"
            >
              <MapPin className="h-4 w-4" aria-hidden="true" />
              {estado === "buscando" ? "Buscando dónde estás…" : "Agregar mi ubicación al mensaje"}
            </button>
            <p className="mt-1 text-text-muted" role={estado === "error" ? "alert" : undefined}>
              {estado === "error"
                ? "No pudimos obtener tu ubicación. Puedes escribirla en el mensaje."
                : `La ${objeto} no tiene GPS. Si quieres, tu celular puede contar dónde estás. No la guardamos.`}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
