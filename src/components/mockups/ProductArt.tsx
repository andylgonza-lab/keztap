import Image from "next/image";
import { assetPath } from "@/config/deploy";
import type { ProductKind } from "@/config/design-tokens";
import { inkColor, productColors } from "@/config/design-tokens";
import type { Product } from "@/config/products";

/**
 * Imagen de producto. Si el producto tiene foto (`product.image`), la usa.
 * Si no, muestra una ILUSTRACIÓN PLACEHOLDER claramente marcada.
 * Para reemplazar: deja la foto en /public/productos/ y pon la ruta en
 * src/config/products.ts → image: "/productos/archivo.webp".
 */
export function ProductArt({ product, compact = false }: { product: Product; compact?: boolean }) {
  const color = productColors[product.kind];
  const etiqueta = `absolute left-2.5 top-2.5 rounded-full border border-border bg-bg/85 font-semibold text-text-muted backdrop-blur ${
    compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"
  }`;

  if (product.image) {
    return (
      <div className="relative aspect-[4/3] overflow-hidden rounded-2xl">
        <Image
          src={assetPath(product.image)}
          alt={product.name}
          fill
          sizes={compact ? "(min-width: 1024px) 18vw, 66vw" : "(min-width: 768px) 40vw, 100vw"}
          className="object-cover"
          style={product.imagePosition ? { objectPosition: product.imagePosition } : undefined}
        />
        {product.imageIsReference && (
          <span className={etiqueta}>Imagen referencial</span>
        )}
      </div>
    );
  }

  return (
    <div
      className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border"
      style={{
        background: `radial-gradient(120% 90% at 70% 10%, ${color}40, transparent 60%), var(--card2)`,
      }}
    >
      <svg viewBox="0 0 320 240" className="h-full w-full" role="img" aria-label={`Ilustración referencial: ${product.name}`}>
        <Art kind={product.kind} color={color} />
      </svg>
      <span className={etiqueta}>{compact ? "Imagen referencial" : "Imagen referencial · reemplazar"}</span>
    </div>
  );
}

function Waves({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <g stroke={color} strokeWidth="5" fill="none" strokeLinecap="round" opacity=".9">
      <path d={`M${x} ${y - 14}a18 18 0 0 1 0 28`} />
      <path d={`M${x + 12} ${y - 26}a32 32 0 0 1 0 52`} opacity=".7" />
      <path d={`M${x + 24} ${y - 38}a46 46 0 0 1 0 76`} opacity=".45" />
    </g>
  );
}

function Art({ kind, color }: { kind: ProductKind; color: string }) {
  switch (kind) {
    case "presentacion":
      return (
        <g>
          <rect x="62" y="66" width="176" height="111" rx="14" className="fill-border" transform="rotate(-8 150 120)" />
          <rect x="78" y="58" width="176" height="111" rx="14" fill={color} transform="rotate(4 166 113)" />
          <g transform="rotate(4 166 113)">
            <rect x="96" y="76" width="34" height="34" rx="9" fill={inkColor} opacity=".85" />
            <rect x="96" y="132" width="90" height="8" rx="4" fill={inkColor} opacity=".7" />
            <rect x="96" y="146" width="58" height="8" rx="4" fill={inkColor} opacity=".45" />
            <Waves x={214} y={140} color={inkColor} />
          </g>
        </g>
      );
    case "sos":
      return (
        <g>
          <ellipse cx="160" cy="124" rx="104" ry="58" fill="none" className="stroke-border" strokeWidth="30" />
          <ellipse cx="160" cy="118" rx="104" ry="58" fill="none" stroke={color} strokeWidth="26" />
          <rect x="128" y="160" width="64" height="40" rx="12" className="fill-bg" stroke={color} strokeWidth="4" />
          <path d="M160 168v24M148 180h24" stroke={color} strokeWidth="6" strokeLinecap="round" />
        </g>
      );
    case "mascota":
      return (
        <g>
          {/* Collar y placa redonda con una huella */}
          <path d="M40 70c40 34 200 34 240 0" fill="none" className="stroke-border" strokeWidth="16" strokeLinecap="round" />
          <circle cx="160" cy="92" r="9" fill="none" className="stroke-text-muted" strokeWidth="5" />
          <circle cx="160" cy="150" r="56" fill={color} />
          <g fill={inkColor} opacity=".85">
            <ellipse cx="160" cy="166" rx="20" ry="16" />
            <ellipse cx="134" cy="140" rx="8" ry="10" />
            <ellipse cx="150" cy="128" rx="8" ry="10" />
            <ellipse cx="170" cy="128" rx="8" ry="10" />
            <ellipse cx="186" cy="140" rx="8" ry="10" />
          </g>
          <Waves x={232} y={150} color={color} />
        </g>
      );
    case "conductor":
      return (
        <g>
          <rect x="70" y="62" width="180" height="114" rx="14" fill={color} />
          <path
            d="M104 136l10-24c3-7 8-10 15-10h46c7 0 12 3 15 10l10 24v18h-96z"
            fill={inkColor}
            opacity=".85"
          />
          <circle cx="122" cy="154" r="9" fill={color} />
          <circle cx="198" cy="154" r="9" fill={color} />
          <rect x="218" y="76" width="20" height="26" rx="5" fill={inkColor} opacity=".85" />
          <circle cx="228" cy="86" r="4" fill={color} />
        </g>
      );
    case "recuerdo":
      return (
        <g>
          <circle cx="160" cy="58" r="16" fill="none" className="stroke-text-muted" strokeWidth="6" />
          <path d="M160 74v18" className="stroke-text-muted" strokeWidth="6" />
          <path
            d="M160 196c-46-30-74-56-74-86 0-20 15-34 34-34 17 0 30 10 40 24 10-14 23-24 40-24 19 0 34 14 34 34 0 30-28 56-74 86z"
            fill={color}
          />
          <g fill={inkColor} opacity=".8">
            <rect x="128" y="118" width="6" height="20" rx="3" />
            <rect x="140" y="110" width="6" height="36" rx="3" />
            <rect x="152" y="104" width="6" height="48" rx="3" />
            <rect x="164" y="112" width="6" height="32" rx="3" />
            <rect x="176" y="118" width="6" height="20" rx="3" />
            <rect x="188" y="122" width="6" height="12" rx="3" />
          </g>
        </g>
      );
  }
}
