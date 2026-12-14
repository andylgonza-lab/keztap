# CLAUDE.md — Plataforma NFC/QR para Chile

> Instrucción para el asistente: lee este archivo completo antes de hacer nada.
> Trabaja por etapas. Explícame en lenguaje simple qué haces y por qué.
> No avances a la siguiente etapa sin mi aprobación. Hoy solo se ejecuta la **ETAPA 1**.

## 1. Negocio

Vendemos productos con chip NFC y código QR (tarjetas PVC, pulseras de silicona, llaveros, stickers).
Cada chip lleva grabada una URL con un ID aleatorio: `https://keztap.cl/c/[slug]`.
El destino se puede cambiar sin regrabar el chip. Mercado: Chile, pagos en CLP.

Cuatro productos, todos en una sola plataforma:

1. **Tarjeta de presentación digital**: contacto, WhatsApp, redes, web, guardar contacto (vCard).
2. **Pulsera SOS**: datos médicos y contactos de emergencia, visibles al escanear.
3. **Tarjeta de conductor**: documentos del vehículo (padrón, permiso de circulación, revisión técnica, seguro, licencia, carnet), protegida con PIN.
4. **Recuerdos eternos**: audios, imágenes y chats de WhatsApp, con visibilidad privada, con PIN o pública.

Precios provisorios (se editan después): tarjeta desde $24.990, pulsera SOS desde $18.990, pack Driver desde $20.990, Recuerdos por definir.

## 2. Marca (configurable)

El nombre de la marca es **provisorio**: `Keztap`. **No lo escribas a mano en los componentes.**
Crea `src/config/brand.ts` con: `name`, `domain`, `tagline`, `whatsapp`, `email`, `instagram`.
Valores por defecto: `name: "Keztap"`, `domain: "keztap.cl"`, `email: "contacto@keztap.cl"`. Todo el sitio lee de ahí, para poder cambiar el nombre en un solo lugar si la marca final es otra.
Usa `Keztap` (con K y Z, pronunciado "kes-tap") en logotipo, metadata, textos legales y JSON-LD. Diseña un logotipo tipográfico simple (wordmark) como placeholder.

## 3. Stack

- Next.js (App Router) + TypeScript
- Tailwind CSS + Framer Motion
- Supabase (Postgres, Auth, Storage)
- Despliegue en Vercel (nota: el plan gratuito es de uso no comercial; al vender se necesita plan de pago o alternativa)
- Pagos con Flow (etapa posterior)
- Toda la interfaz en español de Chile

## 4. Reglas de seguridad (obligatorias en todas las etapas)

- Nunca exponer datos sensibles en páginas públicas. Cada tabla pública tiene una lista explícita de campos visibles.
- Row Level Security (RLS) activado en TODAS las tablas. Cada cliente solo ve y edita lo suyo.
- Slugs aleatorios y criptográficamente seguros, mínimo 12 caracteres (no secuenciales, no adivinables).
- PIN de acceso para Conductor y Recuerdos, guardado como hash (nunca en texto plano).
- Archivos privados con URLs firmadas que expiran. Documentos de vehículo y recuerdos nunca en buckets públicos.
- Validar y sanear toda entrada (por ejemplo con Zod). Rate limiting en rutas públicas.
- Cero secretos en el código: usar variables de entorno y un `.env.example`.
- Los datos de salud (SOS) requieren consentimiento registrado (`consentimiento_at`).
- Cumplir la normativa chilena de protección de datos personales (Ley 21.719): dejar la estructura lista para términos, política de privacidad y consentimiento.

## 5. Sistema de diseño

**Estilo:** moderno, oscuro y premium, con degradados suaves, bordes redondeados grandes, mucho espacio en blanco, tipografía limpia (sugerida: Inter o Plus Jakarta Sans para texto, y un display como Sora o Space Grotesk para títulos).

**Tokens de color** (definir como variables CSS y en `tailwind.config`):

| Token | Valor | Uso |
|---|---|---|
| `bg` | `#0A0F1E` | Fondo principal |
| `surface` | `#121A2E` | Tarjetas y secciones |
| `border` | `#1F2A44` | Bordes sutiles |
| `text` | `#F5F7FB` | Texto principal |
| `text-muted` | `#9AA7C0` | Texto secundario |
| `brand-from` / `brand-to` | `#6366F1` → `#22D3EE` | Degradado de marca (titulares destacados, glows, líneas) |
| `cta` | `#FF7A45` | **Solo** botones de compra y acción principal |
| `cta-text` | `#0A0F1E` | Texto sobre el botón CTA (mejor contraste que blanco) |
| `success` | `#22C55E` | Confirmaciones |
| `danger` | `#EF4444` | **Solo** contexto de emergencia/SOS |

**Color por producto:** tarjeta de presentación = cian `#22D3EE`, SOS = rojo `#EF4444`, conductor = ámbar `#F59E0B`, recuerdos = violeta `#A78BFA`.

**Criterio de conversión:** el color del botón de compra (naranja) no se usa en ningún otro elemento, para que destaque sobre el fondo oscuro. Contraste mínimo WCAG AA en todo texto. Una sola acción principal por pantalla.

**Animaciones** (Framer Motion, sutiles y con propósito):
- Aparición de secciones al hacer scroll (fade + translate).
- Hero: mockup de celular con ondas NFC que aparecen cuando una tarjeta se acerca (loop suave).
- Parallax leve en mockups.
- Contadores animados en la barra de cifras.
- Micro-interacciones en botones y tarjetas (hover, tap).
- Respetar `prefers-reduced-motion` (desactivar o reducir animaciones).
- Mobile-first: la mayor parte del tráfico será desde celular. Rendimiento objetivo: Lighthouse > 90.

## 6. ETAPA 1 (lo único que se hace ahora)

### A. Proyecto base
- Crear el proyecto Next.js con el stack indicado, estructura limpia (`src/app`, `src/components`, `src/lib`, `src/config`).
- Crear `src/config/brand.ts` y los tokens de diseño.
- Crear `.env.example` y `.gitignore` correctos. Inicializar Git con un primer commit.

### B. Esquema de base de datos
Crear migraciones SQL en `/supabase/migrations` con estas tablas, con RLS y comentarios:
`tags`, `card_profiles`, `sos_profiles`, `sos_contacts`, `vehicles`, `vehicle_documents`, `memories`, `memory_items`, `scan_events`, `products`, `orders`, `order_items`, `payments`.

Detalles clave:
- `tags`: `slug` único, `tipo` (presentacion | sos | conductor | recuerdo), `owner_id` (nulo hasta activar), `estado` (inventario | vendido | activa | suspendida | perdida), `codigo_activacion` (hash).
- `sos_profiles`: incluye `campos_visibles` (jsonb) y `consentimiento_at`.
- `vehicles`: incluye `pin_hash`. `vehicle_documents`: tipo, ruta del archivo en Storage, fecha de vencimiento.
- `memories`: visibilidad (privada | pin | publica), `pin_hash`. `memory_items`: tipo (audio | imagen | chat | video | texto), ruta del archivo, tamaño en bytes, orden.
- `scan_events`: fecha y tag; guardar IP solo como hash, sin datos innecesarios.

Al terminar, explícame en lenguaje simple las decisiones de seguridad que tomaste.

### C. Landing page (ruta `/`)
Secciones, en este orden:
1. **Hero**: titular fuerte, mockup de celular con animación NFC, botón CTA "Ver productos" y botón secundario "Cómo funciona".
2. **Barra de confianza**: envío a todo Chile, pago seguro, sin apps ni batería, garantía.
3. **Los 4 productos**: tarjetas grandes con mockup, color propio, precio "desde" y botón de compra.
4. **Demo en vivo**: perfil de ejemplo que la persona puede abrir (datos ficticios).
5. **Cómo funciona**: 3 pasos con animación al hacer scroll.
6. **Casos de uso**: escenas concretas (por ejemplo: adulto mayor que se desorienta, niño en la playa, fiscalización en carretera, reunión de negocios, recuerdo familiar).
7. **Privacidad y seguridad**: explicar qué datos se guardan, quién los ve y cómo se controlan.
8. **Planes y precios**.
9. **Testimonios** (placeholders claramente marcados como ficticios).
10. **FAQ** con acordeón.
11. **CTA final** con botón de WhatsApp.
12. **Footer** con enlaces legales (privacidad, términos, consentimiento).

Reglas de contenido:
- Textos en español de Chile, cercanos y claros, sin tecnicismos.
- No afirmar nada que no podamos cumplir: no prometer validez legal ante fiscalizaciones, no prometer almacenamiento "eterno" sin condiciones, no decir que la pulsera tiene GPS.
- Referencias de **estructura** (no copiar textos, imágenes ni marcas): tnfc.cl, tuk.cl, poolsos.cl, sospro.cl, vidaclick.cl.
- Imágenes: usar placeholders claramente identificados, fáciles de reemplazar.

### D. SEO y técnica
- Metadata en `es-CL`, Open Graph, `sitemap.xml`, `robots.txt`, JSON-LD (Organization y Product).
- Componentes accesibles (teclado, etiquetas ARIA, foco visible).

### E. Verificación
- Ejecutar el proyecto en local y comprobar que compila sin errores ni advertencias.
- Explicarme paso a paso cómo verlo en mi computador (`npm run dev`) y cómo conectar Supabase.

## 7. Al terminar la Etapa 1

Dame un resumen de lo hecho y una lista de lo que falta para la **Etapa 2**:
login de clientes, panel del cliente y página pública `/c/[slug]` de la tarjeta de presentación.

## 8. Hoja de ruta (no ejecutar todavía)

1. Etapa 2: login, panel del cliente, página pública de tarjeta de presentación.
2. Etapa 3: panel de administración (generar lotes de slugs, inventario, ventas).
3. Etapa 4: pulsera SOS (consentimiento, campos visibles, modo emergencia).
4. Etapa 5: checkout con Flow y envíos.
5. Etapa 6: tarjeta de conductor (tras confirmar el marco legal).
6. Etapa 7: recuerdos eternos (almacenamiento, planes, qué pasa si el negocio cierra).
