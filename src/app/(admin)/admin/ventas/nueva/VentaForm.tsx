"use client";

import { useActionState, useState } from "react";
import { buttonClasses } from "@/components/ui/Button";
import { Field, inputClasses, Notice } from "@/components/ui/Field";
import { orderEstadoLabel, type OrderEstado } from "@/lib/admin-labels";
import { formatCLP } from "@/lib/format";
import { registrarVenta, type VentaState } from "../actions";

export type ProductoVenta = { id: string; nombre: string; precio_clp: number | null };

const estadosIniciales: OrderEstado[] = ["pagada", "pendiente", "preparando", "enviada", "entregada"];

export function VentaForm({ productos }: { productos: ProductoVenta[] }) {
  const [state, action, pending] = useActionState<VentaState, FormData>(registrarVenta, {});
  const v = state.values ?? {};
  const e = state.fieldErrors ?? {};
  const [cantidades, setCantidades] = useState<Record<string, number>>(() =>
    Object.fromEntries(productos.map((p) => [p.id, Number.parseInt(v[`cantidad_${p.id}`] ?? "0", 10) || 0])),
  );
  const [envio, setEnvio] = useState(Number.parseInt(v.envio ?? "0", 10) || 0);
  const subtotal = productos.reduce((s, p) => s + (p.precio_clp ?? 0) * (cantidades[p.id] ?? 0), 0);

  return (
    <form action={action} noValidate className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-6">
        {state.error && <Notice tone="error">{state.error}</Notice>}

        <div className="grid items-start gap-6 2xl:grid-cols-2">
        <fieldset className="min-w-0 space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
          <legend className="px-1 font-display text-lg font-bold">Quién compra</legend>
          <Field id="nombre" name="nombre" label="Nombre" defaultValue={v.nombre} error={e.nombre} autoComplete="off" required maxLength={120} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="telefono" name="telefono" label="Celular" hint="Opcional." type="tel" inputMode="tel" defaultValue={v.telefono} error={e.telefono} autoComplete="off" />
            <Field id="email" name="email" label="Correo" hint="Opcional." type="email" defaultValue={v.email} error={e.email} autoComplete="off" />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field id="region" name="region" label="Región" hint="Opcional." defaultValue={v.region} maxLength={60} />
            <Field id="comuna" name="comuna" label="Comuna" hint="Opcional." defaultValue={v.comuna} maxLength={60} />
          </div>
          <Field id="direccion" name="direccion" label="Dirección de despacho" hint="Opcional." defaultValue={v.direccion} error={e.direccion} maxLength={200} />
          <Field id="notas" name="notas" label="Notas" hint="Opcional. Por ejemplo: entregar después de las 18:00.">
            <textarea id="notas" name="notas" rows={2} maxLength={500} defaultValue={v.notas} className={`${inputClasses} py-3`} />
          </Field>
        </fieldset>

        <div className="min-w-0 space-y-6">
        <fieldset
          className="min-w-0 rounded-3xl border border-border bg-surface p-5 sm:p-6"
          aria-describedby={e.productos ? "productos-error" : undefined}
        >
          <legend className="px-1 font-display text-lg font-bold">Qué compró</legend>
          <ul className="mt-2 divide-y divide-border">
            {productos.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-4 py-3">
                <label htmlFor={`cantidad_${p.id}`} className="min-w-0 flex-1 text-sm">
                  <span className="font-semibold">{p.nombre}</span>
                  <span className="block text-text-muted">{p.precio_clp === null ? "Precio por definir" : formatCLP(p.precio_clp)}</span>
                </label>
                <input
                  id={`cantidad_${p.id}`}
                  name={`cantidad_${p.id}`}
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={100}
                  disabled={p.precio_clp === null}
                  value={cantidades[p.id] ?? 0}
                  onChange={(ev) => setCantidades((c) => ({ ...c, [p.id]: Math.max(0, Number.parseInt(ev.target.value, 10) || 0) }))}
                  className={`${inputClasses} h-11 max-w-24 shrink-0 text-right`}
                />
              </li>
            ))}
          </ul>
          {e.productos && (
            <p id="productos-error" className="mt-2 text-sm font-medium text-danger-text">
              {e.productos}
            </p>
          )}
        </fieldset>

        <fieldset className="space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6">
          <legend className="px-1 font-display text-lg font-bold">Tarjetas que entregas</legend>
          <Field
            id="tarjetas"
            name="tarjetas"
            label="Enlaces de las tarjetas"
            hint="Pega un enlace por línea (o acerca el celular a cada tarjeta y copia el enlace). Quedarán asignadas a esta venta y entrarán en su instructivo, con su código."
            error={e.tarjetas}
          >
            <textarea
              id="tarjetas"
              name="tarjetas"
              rows={3}
              defaultValue={v.tarjetas}
              aria-invalid={e.tarjetas ? true : undefined}
              aria-describedby={["tarjetas-ayuda", e.tarjetas ? "tarjetas-error" : ""].filter(Boolean).join(" ")}
              className={`${inputClasses} py-3 font-mono text-sm`}
              placeholder="https://keztap.cl/c/…"
            />
          </Field>
        </fieldset>
        </div>
        </div>
      </div>

      <aside className="h-fit space-y-4 rounded-3xl border border-border bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
        <h2 className="font-display text-lg font-bold">Resumen</h2>
        <div>
          <label htmlFor="canal" className="block text-sm font-semibold">
            Por dónde llegó
          </label>
          <select id="canal" name="canal" defaultValue={v.canal ?? "whatsapp"} className={`${inputClasses} mt-1.5 h-11`}>
            <option value="whatsapp">WhatsApp</option>
            <option value="presencial">En persona</option>
            <option value="otro">Otro</option>
          </select>
        </div>
        <div>
          <label htmlFor="estado" className="block text-sm font-semibold">
            Estado
          </label>
          <select id="estado" name="estado" defaultValue={v.estado ?? "pagada"} className={`${inputClasses} mt-1.5 h-11`}>
            {estadosIniciales.map((es) => (
              <option key={es} value={es}>
                {orderEstadoLabel[es]}
              </option>
            ))}
          </select>
        </div>
        <Field
          id="envio"
          name="envio"
          label="Envío (CLP)"
          type="number"
          inputMode="numeric"
          min={0}
          value={envio}
          onChange={(ev) => setEnvio(Math.max(0, Number.parseInt(ev.target.value, 10) || 0))}
          error={e.envio}
        />
        <dl className="space-y-1 border-t border-border pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-text-muted">Productos</dt>
            <dd className="tabular-nums">{formatCLP(subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-text-muted">Envío</dt>
            <dd className="tabular-nums">{formatCLP(envio)}</dd>
          </div>
          <div className="flex justify-between text-base font-bold">
            <dt>Total</dt>
            <dd className="tabular-nums">{formatCLP(subtotal + envio)}</dd>
          </div>
        </dl>
        <p className="text-xs text-text-muted">Los precios se toman del catálogo al guardar.</p>
        <button type="submit" disabled={pending} className={buttonClasses("cta", "lg", "w-full")}>
          {pending ? "Guardando…" : "Registrar venta"}
        </button>
      </aside>
    </form>
  );
}
