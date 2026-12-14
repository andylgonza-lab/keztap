# Keztap

Plataforma de productos con chip NFC y código QR para Chile: tarjeta de presentación digital,
pulsera SOS, tarjeta de conductor y recuerdos.

> El nombre "Keztap" es provisorio. Se cambia en un solo lugar: `src/config/brand.ts`.

## Stack

Next.js 16 (App Router) · TypeScript · Tailwind CSS 4 · Framer Motion · Supabase (Postgres, Auth, Storage) · Zod

## Ver el sitio en tu computador

Requisitos: [Node.js](https://nodejs.org) 20 o superior.

```bash
npm install          # solo la primera vez
cp .env.example .env.local
npm run dev
```

Abre http://localhost:3000. Los cambios en el código se ven al instante.

Otros comandos:

| Comando | Para qué sirve |
|---|---|
| `npm run build` | Compila la versión de producción (revisa errores) |
| `npm start` | Sirve la versión compilada |
| `npm run lint` | Revisa el estilo del código |

La landing **no necesita Supabase** para funcionar. Supabase se usa desde la Etapa 2 (login y panel).

## Conectar Supabase

1. Crea un proyecto en https://supabase.com (región sugerida: São Paulo, la más cercana a Chile).
2. En **Project Settings → API Keys** copia a `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL` (Project URL)
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (publishable key)
   - `SUPABASE_SECRET_KEY` (secret key: **nunca** la compartas ni la subas a Git)
3. Aplica las migraciones de `supabase/migrations/`, con una de estas dos opciones:
   - **Con la CLI de Supabase** (recomendado):
     ```bash
     npx supabase login
     npx supabase link --project-ref TU_PROJECT_REF
     npx supabase db push
     ```
   - **A mano:** en el **SQL Editor** del panel de Supabase, pega y ejecuta cada archivo de
     `supabase/migrations/` **en orden** (0001 → 0008), y luego `supabase/seed.sql`.
4. Reinicia `npm run dev`.

## Estructura

```
src/
  app/            Rutas. app/(sitio)/ = páginas públicas del negocio (landing, demos, legales),
                  con header, footer y botones flotantes. La carpeta entre paréntesis no cambia la URL.
  components/     Componentes (landing, layout, mockups, perfiles, theme, UI)
  config/         brand.ts (marca y WhatsApp), design-tokens.ts (colores), products.ts (catálogo y precios)
  content/        Textos: FAQ y datos ficticios de las demos
  lib/            Utilidades: slugs seguros, formato CLP, JSON-LD, clientes de Supabase
supabase/
  migrations/     Esquema de base de datos con RLS
  seed.sql        Productos y versiones legales iniciales
```

## Colores y temas

El visitante elige entre 2 paletas (A: menta, negro y blanco · B: azul, negro y menta) y fondo claro u oscuro, desde el header o el footer. La elección se guarda en su navegador.

- **Colores:** variables CSS en `src/app/globals.css` (una sección por combinación). Los componentes no llevan colores fijos.
- **Selector:** `src/components/theme/ThemeControls.tsx`. **Partículas:** `src/components/theme/ParticlesBackground.tsx`.
- **Sin parpadeo:** un script mínimo en `src/app/layout.tsx` (definido en `src/lib/theme.ts`) aplica la elección antes de pintar.
- **Botones flotantes:** `src/components/layout/WhatsAppButton.tsx` y `BackToTop.tsx`. Si `whatsapp` queda vacío en `brand.ts`, el botón de WhatsApp no aparece.

## Reemplazar placeholders

- **Fotos de productos:** deja la imagen en `public/productos/` y pon la ruta en `image` dentro de `src/config/products.ts`.
- **WhatsApp e Instagram reales:** `src/config/brand.ts`.
- **Testimonios:** `src/components/landing/Sections.tsx` (hoy son ficticios y están marcados).
- **Textos legales:** `src/app/(sitio)/privacidad`, `src/app/(sitio)/terminos`, `src/app/(sitio)/consentimiento` (borradores; requieren revisión de un abogado).

## Seguridad (resumen)

- RLS activado en todas las tablas: cada cliente solo ve y edita lo suyo.
- Permisos por columna: hashes de PIN y códigos de activación nunca son legibles desde la app.
  Por eso, en `tags`, `sos_profiles`, `vehicles`, `memories`, `payments` y `consents` hay que
  pedir columnas explícitas (`.select('id, patente')`), no `select('*')`.
- Páginas públicas leen mediante funciones con una lista explícita de campos.
- PIN y códigos con bcrypt y bloqueo tras 5 intentos fallidos.
- Archivos privados en buckets privados, entregados con URLs firmadas que expiran.
- Datos de salud solo con consentimiento registrado (fecha la pone la base de datos).

## Despliegue

Pensado para Vercel. Ojo: el plan gratuito (Hobby) es solo para uso no comercial; para vender
se necesita el plan Pro o una alternativa.
