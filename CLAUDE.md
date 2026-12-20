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

Precios provisorios (se editan después): tarjeta $24.990, pulsera SOS $18.990, pack Driver $20.990, Recuerdos por definir. Se muestran sin "desde". Pendiente: revisar precios y promociones.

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

**Estilo:** moderno, limpio y vivo, con bordes redondeados grandes, mucho espacio en blanco, brillos suaves y tipografía clara (sugerida: Sora para títulos y texto; Inter como alternativa). Mobile-first.

**Referencia visual obligatoria:** `/reference/keztap-menta-negro.html` (el usuario lo copiará a esa carpeta). Ábrelo y replica su estilo, paletas, efecto de partículas y selector. No lo copies tal cual: reimplementa todo en componentes React/Tailwind reutilizables.

### 5.1 El visitante elige su paleta y su fondo

El sitio ofrece **2 paletas × 2 fondos = 4 combinaciones**, que el cliente cambia desde un selector:

- **Paleta A:** menta, negro y blanco.
- **Paleta B:** azul, negro y menta.
- **Fondo:** claro u oscuro.

Reglas del selector:
- Atributos en `<html>`: `data-pal="a|b"` y `data-mode="l|d"`. Todos los colores salen de variables CSS que cambian según esos atributos. Prohibido escribir colores fijos en los componentes (salvo los colores por producto, ver abajo).
- Ubicación: en el header (escritorio: botones compactos; celular: un ícono de paleta que abre un panel pequeño) y repetido en el footer.
- Controles: dos botones de paleta (con una muestra de color), dos de fondo (Claro / Oscuro) y un interruptor "Partículas". Accesibles: `aria-pressed`, etiquetas claras, navegables con teclado, foco visible.
- Persistencia: guardar la elección en `localStorage` (dentro de `try/catch`; si falla, seguir sin guardar).
- Valores por defecto: paleta **B**; fondo según `prefers-color-scheme` del dispositivo.
- Sin parpadeo al cargar: un script inline muy pequeño en el `<head>` del layout aplica `data-pal` y `data-mode` guardados antes del primer pintado.
- Transición suave (300 a 400 ms) al cambiar colores; las partículas leen los colores nuevos al instante.
- Las páginas de clientes (`/c/[slug]`) también respetan la elección del visitante.

### 5.2 Tokens de color (variables CSS)

Variables: `--bg`, `--bg2` (final del degradado de fondo), `--fg`, `--mut`, `--card`, `--line`, `--pc1` y `--pc2` (tríos RGB para las partículas: `10,10,10`), `--cta`, `--ctafg`, `--hd` (degradado de cabeceras y tarjeta NFC) y las del acento del titular.

| Combinación | bg / bg2 | fg / mut | pc1 / pc2 | cta / ctafg | Acento del titular |
|---|---|---|---|---|---|
| **A claro** | `#FFFFFF` / `#E6FFF5` | `#0A0A0A` / `#4B5563` | `10,10,10` / `16,185,140` | `#2FE0A8` / `#0A0A0A` | Marcador menta `#2FE0A8` detrás del texto negro |
| **A oscuro** | `#0A0A0A` / `#0E211B` | `#FFFFFF` / `#A9B4B0` | `255,255,255` / `47,224,168` | `#2FE0A8` / `#0A0A0A` | Texto menta `#2FE0A8` |
| **B claro** | `#FFFFFF` / `#E8F0FF` | `#0A0A0A` / `#4B5563` | `37,99,235` / `16,185,140` | `#2563EB` / `#FFFFFF` | Degradado `#1D4ED8` a `#0D9488` |
| **B oscuro** | `#05070D` / `#0B1A3D` | `#FFFFFF` / `#A9B6D6` | `96,165,250` / `47,224,168` | `#2FE0A8` / `#0A0A0A` | Degradado `#60A5FA` a `#2FE0A8` |

Valores comunes: `--card` = blanco al 88% en claro y blanco al 7% en oscuro; `--line` = negro al 13% en claro y blanco al 15% en oscuro; `--hd` = degradado `#2FE0A8` a `#0A0A0A` en A y `#2563EB` a `#2FE0A8` en B.

**Color por producto (fijo en las 4 combinaciones):** tarjeta `#2FE0A8`, SOS `#EF4444` (el rojo solo en contexto de emergencia), conductor `#F59E0B`, recuerdos `#3B82F6`.

**Reglas de color:**
- La menta **nunca** va como color de texto sobre fondo claro (no se lee). Sobre claro se usa como relleno, marcador o fondo de botón con texto negro.
- Contraste mínimo WCAG AA en las 4 combinaciones. Verificarlo y corregir lo que falle.
- Una sola acción principal por pantalla; el color del botón de compra no se usa en otros elementos.
- El celular del hero es siempre negro (`#0A0A0A`), con la pantalla tomando los colores del tema.

### 5.3 Efecto de partículas NFC (componente `ParticlesBackground`)

> **Quitado en diciembre de 2026** a pedido del dueño, porque hacía más lenta la página en celulares. No volver a agregarlo sin preguntar. Se conserva la descripción como referencia.

Componente cliente con un `<canvas>` fijo a pantalla completa detrás del contenido (`position: fixed; pointer-events: none; z-index: 0`). Los eventos se escuchan en `window`.

- **Nodos:** cantidad `min(floor(ancho × alto / 18000), 65)`, radio 1,5 a 3,5 px, velocidad 0,45, rebote en los bordes. Un tercio de los nodos usa `--pc2`; el resto, `--pc1`.
- **Conexiones por proximidad:** línea entre nodos a menos de 110 px, con opacidad que baja con la distancia.
- **Cursor o dedo:** línea en color `--pc2` hacia los nodos a menos de 140 px, como si acercaras un celular al chip.
- **Ondas NFC:** al hacer clic o tocar, nace un círculo que se expande (hasta 240 px en escritorio y 200 px en celular) y se desvanece. Sin onda automática desde el centro (se quitó en diciembre de 2026 porque distraía).
- **Colores:** leer `--pc1` y `--pc2` con `getComputedStyle` al montar y cada vez que cambie el tema.
- **Rendimiento:** `devicePixelRatio` máximo 2, `requestAnimationFrame`, pausar si `document.hidden`, limpiar listeners al desmontar, reiniciar al cambiar el tamaño de la ventana.
- **Accesibilidad:** si `prefers-reduced-motion` está activo, no animar (dibujar un cuadro estático o nada). El interruptor "Partículas" del selector lo apaga, y esa preferencia también se guarda.

### 5.4 Otras animaciones (Framer Motion, sutiles y con propósito)

- Aparición de secciones al hacer scroll (fade y desplazamiento corto).
- Hero: celular con leve flotación y tarjeta NFC con anillos que se expanden hacia el celular.
- Tarjetas de producto: elevación y brillo del color del producto al pasar el cursor.
- Botón de compra con pulso suave.
- Contadores animados en la barra de cifras.
- Respetar `prefers-reduced-motion` en todo.
- Rendimiento objetivo: Lighthouse mayor a 90 en celular.

### 5.5 Botón flotante "Volver al inicio"

Componente cliente `BackToTop`, presente en todas las páginas públicas.

- **Cuándo aparece:** después de bajar unos 400 px. Al estar arriba, se oculta. Entra y sale con una animación suave (fade y leve desplazamiento).
- **Posición:** fijo abajo a la derecha, con margen de 16 a 24 px más `env(safe-area-inset-bottom)` y `env(safe-area-inset-right)` para no quedar tapado en iPhone. Se apila **encima** del botón flotante de WhatsApp (5.6), con 12 px de separación, sin superponerse.
- **Diseño:** botón circular de 48 px (mínimo 44 px de área táctil), con ícono de flecha hacia arriba. Usa las variables del tema (`--card`, `--line`, `--fg`) y, al pasar el cursor, un borde y brillo suaves con `--cta`. Debe verse bien en las 4 combinaciones de paleta y fondo.
- **Acción:** sube al inicio con desplazamiento suave (`scrollTo({ top: 0, behavior: "smooth" })`). Si `prefers-reduced-motion` está activo, sube sin animación.
- **Accesibilidad:** es un `<button>` con `aria-label="Volver al inicio"`, navegable con teclado y con foco visible.
- **Rendimiento:** escuchar el scroll con un listener pasivo (o `IntersectionObserver`) y no provocar renders innecesarios.
- **Dónde NO va:** ni en las páginas de clientes (`/c/[slug]`) ni en el panel del cliente ni en el de administración. Solo en la landing y las páginas públicas del negocio.

### 5.6 Botón flotante de WhatsApp

Componente cliente `WhatsAppButton`, en la landing y las páginas públicas del negocio (mismas exclusiones que en 5.5).

- **Enlace:** `https://wa.me/<número>?text=<mensaje codificado>`, abierto en una pestaña nueva (`target="_blank"` con `rel="noopener noreferrer"`). El número viene de `src/config/brand.ts` (`whatsapp`), en formato internacional sin `+`, espacios ni guiones (por ejemplo `569XXXXXXXX`). Si el campo está vacío, el botón no se muestra.
- **Mensaje precargado:** "Hola, quiero información sobre los productos de Keztap" (tomar el nombre desde `brand.ts`).
- **Posición:** fijo abajo a la derecha, con `env(safe-area-inset-bottom)` y `env(safe-area-inset-right)`. Está **siempre visible** y ocupa la posición más baja. El botón "Volver al inicio" (5.5) se apila justo **encima**, con 12 px de separación, y nunca se superponen.
- **Diseño:** botón circular de 56 px con el ícono de WhatsApp. Usa el verde reconocible de WhatsApp (`#25D366`) con el ícono blanco. Es la única excepción a la regla de colores del tema, porque el reconocimiento de la marca pesa más. Sombra suave y un pulso discreto cada pocos segundos para llamar la atención.
- **Etiqueta:** en escritorio, al pasar el cursor, se despliega un texto "Escríbenos por WhatsApp". En celular se muestra solo el ícono.
- **Accesibilidad:** `aria-label="Escribir por WhatsApp"`, foco visible, área táctil de mínimo 44 px, y sin animaciones si `prefers-reduced-motion` está activo.
- **Privacidad:** no pedir ni enviar datos personales desde el sitio; la conversación ocurre dentro de WhatsApp.
- **Consistencia:** el mismo número se usa en la sección de CTA final y en el footer, siempre leído desde `brand.ts`.

### 5.7 Voz y textos: humanos, simples y cercanos

**Objetivo:** que cualquier persona, aunque nunca haya usado tecnología, entienda en segundos qué es Keztap, sienta que le hablan a ella y se sienta parte de algo: una red de personas conectadas. Esta sección manda sobre cualquier texto que escribas, en la landing, el panel del cliente, los correos, los errores y los formularios.

**Principios**
1. **Habla como una persona de confianza**, no como una empresa de tecnología. Imagina que le explicas a tu mamá o a tu vecino.
2. **Tuteo, español de Chile**, cercano y respetuoso. Sin jergas exageradas ni groserías.
3. **Frases cortas** (idealmente menos de 20 palabras), una idea por frase, párrafos de 2 a 3 frases.
4. **Primero las personas y las situaciones, después la tecnología.** Parte por lo que ganan ("tu familia sabe a quién llamar") y solo si hace falta, explica cómo funciona.
5. **Haz sentir parte del sistema.** Nombra a las personas que se conectan: "tu familia", "tus clientes", "tu gente", "los tuyos". Usa "tu espacio", "tu tarjeta", "tu página".
6. **Honestidad ante todo.** No prometas de más (ver reglas de contenido). La cercanía no se logra exagerando.
7. **Cero tecnicismos.** Si uno es inevitable, explícalo en la misma frase con palabras simples.

**Glosario: en vez de... usa...**

| En vez de | Usa |
|---|---|
| NFC | "acercar la tarjeta al celular" (mencionar "NFC" solo en preguntas frecuentes y fichas técnicas, explicado) |
| QR | "código para escanear con la cámara" |
| Chip, tag | "la tarjeta", "la pulsera" |
| Perfil | "tu página" |
| Link, URL, enlace | "tu página" (o "el link", si es natural) |
| Plataforma, panel, dashboard | "tu espacio" |
| Configurar | "completar tus datos" |
| Activar | "dejarla lista" |
| Sin app | "no necesitas instalar nada" |
| Escanear | "acercar el celular" o "pasar la cámara" |
| Base de datos, cifrado, servidores | "guardamos tu información con cuidado" (el detalle técnico va solo en la política de privacidad) |
| Usuario | "tú" o "persona" |
| Suscripción | "plan mensual" |

**Cómo generar cercanía y pertenencia**
- **Sección nueva "Tu círculo"**, entre "Cómo funciona" y "Casos de uso": una visual con tu persona al centro y nodos animados alrededor (Familia, Clientes, Emergencias, Tu auto, Tus recuerdos), conectados con líneas luminosas como las del efecto de partículas. Al pasar el cursor o tocar un nodo, se ilumina y muestra una frase corta. Mensaje: todo lo que te conecta, en un solo toque.
- **Imágenes con personas** (placeholders claramente marcados), no solo dispositivos.
- **Bienvenida y microtextos cálidos:** "Hola, Camila", "Listo, ya quedó guardado", "Te damos la bienvenida a Keztap. Tu tarjeta ya está conectada."
- **Testimonios y cifras:** solo reales. Mientras no existan, placeholders marcados como "ejemplo". No inventar nombres, números de clientes ni reseñas.
- **Políticas legales:** poner arriba un resumen "En pocas palabras" en lenguaje simple, y debajo el texto legal completo.

**Errores y avisos (ejemplos del tono)**
- "Algo no salió bien de nuestro lado. Inténtalo de nuevo en un momento."
- "Ese código no es correcto. Revísalo y vuelve a intentar."
- "Falta tu número de contacto. Agrégalo para continuar."
- Nunca mostrar mensajes técnicos crudos ni culpar a la persona.

**Banco de textos base** (punto de partida; el dueño del negocio los puede editar)

- **Hero:** etiqueta "Para ti y para los tuyos". Título "Tu información, a un toque." Texto: "Una tarjeta o una pulsera que lleva lo importante por ti: tu contacto, tus datos de emergencia, los papeles del auto o tus recuerdos. Acércala a un celular y listo. No hay que instalar nada." Botones: "Quiero la mía" y "Ver cómo funciona".
- **Barra de confianza** (publicar solo lo que sea cierto): "Despachamos a todo Chile", "Pagas de forma segura", "Sin apps ni pilas", "Te ayudamos por WhatsApp".
- **Tarjeta de presentación:** "Que te encuentren y te recuerden. Acercan su celular a tu tarjeta y ven tu nombre, tu WhatsApp y tus redes. Si cambias de número, lo actualizas tú y tu tarjeta sigue sirviendo."
- **Pulsera SOS:** "Si alguna vez no puedes explicar lo que te pasa, tu pulsera lo hace por ti: quién eres, qué necesitan saber y a quién llamar. Tú eliges qué información se muestra."
- **Tarjeta de conductor:** "Ten a mano los datos y documentos de tu vehículo, sin revolver la guantera. Se abren con tu clave. Recuerda que los documentos oficiales siguen siendo los que exige la ley."
- **Recuerdos:** "Una voz que no quieres olvidar, una foto, una conversación. Guárdalas en un lugar cuidado y compártelas con quienes tú quieras, con solo acercar el celular."
- **Cómo funciona:** 1. "Elige la tuya: escoge tarjeta o pulsera, según lo que necesites." (Aún no se define si habrá opciones de color o diseño: no prometerlas.) 2. "Cuéntanos qué mostrar: completa tus datos en tu espacio, como llenar una ficha. Tú decides qué se ve y qué no." 3. "Acércala y listo: quien acerque su celular verá tu página al instante. Sin apps, sin pilas, sin complicaciones."
- **Tu círculo:** título "Todo lo que te conecta, en un solo toque". Texto: "Tu familia, tus clientes, tus amigos y quien te ayude en un momento difícil. Keztap hace que lleguen a ti, y tú a ellos, sin vueltas."
- **Casos de uso (escenas):**
  - "Tu papá sale a caminar y se desorienta. Alguien lo ve, acerca su celular a la pulsera y encuentra a quién llamar. En minutos, ya estás hablando con esa persona."
  - "Conoces a alguien en un evento. En vez de buscar un papel, acercas tu tarjeta. Ya tiene tu WhatsApp y a qué te dedicas."
  - "Te piden los papeles del auto. Los abres desde tu tarjeta, con tu clave, sin buscar en la guantera."
  - "Quieres guardar la voz de tu abuela. Un audio, unas fotos, los saludos de cumpleaños. Quedan guardados y a mano para tu familia."
- **Privacidad:** título "Tu información es tuya". Texto: "Tú decides qué se muestra y a quién. Lo más delicado, como tus datos de salud o tus documentos, lo cuidamos con especial atención. Puedes cambiar o borrar tus datos cuando quieras. Y si pierdes tu tarjeta, nos avisas y la desactivamos." (Publicar solo lo que realmente se cumpla.)
- **Preguntas frecuentes** (con las palabras que usaría la gente):
  - "¿Tengo que instalar algo?" No. Quien recibe tu tarjeta solo acerca el celular. Funciona con la mayoría de los celulares actuales, iPhone y Android.
  - "¿Y si cambio de número o de trabajo?" Cambias tus datos en tu espacio y tu tarjeta se actualiza sola. No necesitas comprar otra.
  - "¿Qué pasa si pierdo mi tarjeta o pulsera?" Nos escribes y la desactivamos para que nadie la use.
  - "¿Necesita pilas o cargarse?" No, nunca.
  - "¿La pulsera muestra dónde estoy?" No. No tiene GPS. Solo permite que quien te encuentre sepa a quién llamar.
  - "¿Mis datos están seguros?" Tú eliges qué se ve y los datos delicados van protegidos. El detalle está en nuestra política de privacidad, explicada en palabras simples.
- **CTA final:** título "¿Hablamos?" Texto: "Cuéntanos qué necesitas y te ayudamos a elegir. Sin compromiso." Botón: "Escribir por WhatsApp".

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
3. **Los 4 productos**: tarjetas grandes con mockup, color propio, precio (sin "desde") y botón de compra.
4. **Demo en vivo**: perfil de ejemplo que la persona puede abrir (datos ficticios).
5. **Cómo funciona**: 3 pasos con animación al hacer scroll.
6. **Casos de uso**: escenas concretas (por ejemplo: adulto mayor que se desorienta, niño en la playa, fiscalización en carretera, reunión de negocios, recuerdo familiar).
7. **Privacidad y seguridad**: explicar qué datos se guardan, quién los ve y cómo se controlan.
8. **Planes y precios**.
9. **Testimonios** (placeholders claramente marcados como ficticios).
10. **FAQ** con acordeón.
11. **CTA final** con botón de WhatsApp.
12. **Footer** con enlaces legales (privacidad, términos, consentimiento).

Transversal a todas las secciones: el **selector de paleta y fondo** (sección 5.1) visible en el header y el footer, el fondo de **partículas NFC** (sección 5.3) el botón flotante **Volver al inicio** (sección 5.5) y el botón flotante de **WhatsApp** (sección 5.6).

Reglas de contenido:
- Todos los textos siguen la sección 5.7 (voz humana, simple y cercana, con el glosario y el banco de textos base). Incluir también la sección nueva "Tu círculo".
- No afirmar nada que no podamos cumplir: no prometer validez legal ante fiscalizaciones, no prometer almacenamiento "eterno" sin condiciones, no decir que la pulsera tiene GPS.
- Referencias de **estructura** (no copiar textos, imágenes ni marcas): tnfc.cl, tuk.cl, poolsos.cl, sospro.cl, vidaclick.cl.
- Imágenes: usar placeholders claramente identificados, fáciles de reemplazar.

### D. SEO y técnica
- Metadata en `es-CL`, Open Graph, `sitemap.xml`, `robots.txt`, JSON-LD (Organization y Product).
- Componentes accesibles (teclado, etiquetas ARIA, foco visible).

### E. Verificación
- Ejecutar el proyecto en local y comprobar que compila sin errores ni advertencias.
- Probar las 4 combinaciones de paleta y fondo en escritorio y en celular (simulado): legibilidad, contraste, partículas, persistencia al recargar y ausencia de parpadeo al cargar.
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
