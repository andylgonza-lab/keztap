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
     `supabase/migrations/` **en orden** (0001 → 0017), y luego `supabase/seed.sql`.
     Ojo: el 0012 (agrega el tipo "mascota") se ejecuta **solo**, y recién después el 0013.
4. Genera la sal para las visitas y pégala en `SCAN_IP_SALT` de `.env.local`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
5. Reinicia `npm run dev`.

### Ingreso con Google (forma principal)

1. En https://console.cloud.google.com crea un proyecto (por ejemplo "Keztap").
2. **APIs y servicios → Pantalla de consentimiento de OAuth** (o "Google Auth Platform → Branding"):
   tipo **Externo**, nombre de la app "Keztap", tu correo de soporte, y los permisos básicos
   (`email`, `profile`, `openid`). Agrega tu correo como usuario de prueba mientras pruebas.
3. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web**:
   - *Orígenes de JavaScript autorizados*: `http://localhost:3000` (y luego `https://keztap.cl`).
   - *URI de redireccionamiento autorizados*: `https://TU-PROYECTO.supabase.co/auth/v1/callback`
     (aparece en Supabase → Authentication → Sign In / Providers → Google, como "Callback URL").
4. Copia el **ID de cliente** y el **Secreto** en Supabase → **Authentication → Sign In / Providers → Google**
   y actívalo. (El secreto queda guardado en Supabase, no en este proyecto.)
5. En **Authentication → URL Configuration** agrega `http://localhost:3000/auth/confirmar`
   en *Redirect URLs* (ver abajo).
6. Antes de abrirlo al público, en la pantalla de consentimiento pasa la app a **"En producción"**.

Para dejar **solo** Google (sin la opción por correo), cambia `emailCode` a `false` en
`src/config/auth.ts`.

### Ingreso por correo (opción secundaria)

Para quien no tiene Google: entra con un código que le llega al correo (sin contraseña).

1. **Authentication → URL Configuration**:
   - *Site URL*: `http://localhost:3000` (en producción, `https://keztap.cl`).
   - *Redirect URLs*: agrega `http://localhost:3000/auth/confirmar` (y luego `https://keztap.cl/auth/confirmar`).
2. **Authentication → Email Templates → Magic Link**: reemplaza el contenido por algo así,
   para que el correo traiga el código **y** un enlace que funcione en cualquier navegador:
   ```html
   <h2>Tu código para entrar a Keztap</h2>
   <p style="font-size:28px;letter-spacing:6px"><strong>{{ .Token }}</strong></p>
   <p>O entra directo con este enlace:</p>
   <p><a href="{{ .SiteURL }}/auth/confirmar?token_hash={{ .TokenHash }}&type=email&next=/mi-espacio">Entrar a mi espacio</a></p>
   <p>Si no pediste este correo, ignóralo.</p>
   ```
   Haz lo mismo en la plantilla **Confirm signup** (la reciben las personas nuevas).
3. El correo que trae Supabase de fábrica permite **muy pocos envíos por hora**: sirve para probar.
   Antes de vender, configura un servidor de correo propio (**Authentication → SMTP Settings**,
   por ejemplo Resend o Brevo).

## Panel de administración (`/admin`)

1. Entra al sitio con tu cuenta de Google (así tu cuenta existe en Supabase).
2. En el **SQL Editor** ejecuta `supabase/dev/hacerme_admin.sql`, cambiando el correo por el tuyo.
3. Abre `http://localhost:3000/admin`. Quien no esté en la lista de administradores ve "página no encontrada".

Desde el panel:
- **Crear lote:** genera los enlaces de los chips y los códigos del empaque (hasta 100 por lote).
  Los códigos se muestran **una sola vez**: descarga la planilla o imprime la hoja con QR en ese momento.
- **Tarjetas:** inventario con colores tipo semáforo, filtros, pausar/reactivar y código nuevo.
- **Ventas:** registra ventas hechas por WhatsApp o en persona y asígnales tarjetas.

Los enlaces de los chips usan `https://keztap.cl`. Para pruebas antes de tener el dominio, define
`NEXT_PUBLIC_CHIP_BASE_URL` en `.env.local` (por ejemplo, la dirección temporal del hosting).

### Probar con una tarjeta de prueba

En el **SQL Editor** ejecuta `supabase/dev/crear_tarjeta_prueba.sql`. Te devuelve un `enlace`
(lo que iría grabado en la tarjeta) y un `codigo` (lo que iría impreso en el empaque).
Abre el enlace, toca **Dejarla lista**, entra con tu correo y escribe el código.
(O crea un lote desde el panel de administración.)

## Pulsera SOS

Al dejar lista una pulsera SOS, la persona llega a su editor (`/mi-espacio/sos/[id]`):
- **Para quién es:** para mí, para alguien que cuido, o para un familiar con una condición especial
  (alzhéimer, autismo, etc.). Esta última agrega la sección **"Cómo ayudarle"**.
- **Datos de salud** solo con autorización expresa (Ley 21.719): la fecha la pone la base de datos,
  se registra si la dio un representante, y al retirarla se borran los datos de salud.
- Cada dato tiene su casilla **"Mostrar al escanear"**; la página pública nunca muestra la fecha de nacimiento.
- **Modo búsqueda:** si la persona se pierde, la familia lo activa desde tu espacio. La página pública
  muestra un aviso rojo, el borde de la pantalla late lento (fijo con "reducir movimiento") y un botón
  grande para llamar al primer contacto. Sin modo búsqueda, la página usa un verde azulado de calma.
- **Reportar como perdida** es otra cosa: perdiste la pulsera, y la página deja de mostrar datos.

## Placa para mascotas

Al dejar lista una placa, la persona llega a su editor (`/mi-espacio/mascota/[id]`): foto, nombre,
especie, raza, señas, comuna o sector (nunca la dirección), cuidados, salud, si tiene microchip
(sin el número), recompensa (sin monto) y contactos. No pide consentimiento de salud: no son datos
personales de salud. La página pública habla en primera persona ("¡Hola! Me llamo Toby"), en violeta,
y tiene el mismo **modo búsqueda** que la pulsera SOS. La placa entra al catálogo sin precio
("Próximamente"): ponle precio en Supabase (Table Editor → products → `placa-mascota`).

## Tarjeta de conductor

Al dejarla lista, la persona llega a `/mi-espacio/conductor/[id]`, en tres pasos: datos del vehículo,
clave (6 a 8 números, guardada como hash) y documentos. Solo se aceptan **permiso de circulación,
SOAP, revisión técnica y padrón** (PDF o foto, hasta 10 MB). La licencia y el carnet no se guardan:
una copia no vale en un control (la licencia digital solo vale en la app oficial de Conaset) y
facilitaría suplantar a la persona; la página enlaza a Licencia Digital.

- **Sin la clave no se ve nada**, ni la patente. La clave se revisa en el servidor
  (`verificar_pin_vehiculo`, solo service role), con límite de intentos por conexión y por tarjeta;
  tras 5 claves incorrectas la tarjeta se bloquea 15 minutos.
- Los archivos viven en el bucket **privado** `vehicle-documents` (`<dueño>/<vehículo>/...`). El
  navegador los sube directo a su carpeta; el servidor revisa que sean de verdad un PDF o una foto
  antes de registrarlos. Al abrirlos con la clave se entregan con **enlaces que expiran en 5 minutos**.
- Tu espacio avisa cuando un documento vence en 30 días o menos, o ya venció.
- Necesita `SUPABASE_SECRET_KEY` en el servidor (para revisar la clave y firmar los enlaces).
- Demo con la clave `123456` en `/demo/conductor`. El producto (`pack-driver`) sigue sin precio
  hasta que se lo pongas en Supabase.

## Recuerdos

Al dejarlo listo, la persona llega a `/mi-espacio/recuerdo/[id]`: le pone nombre, elige quién lo ve
(**solo yo**, **con clave** de 6 a 8 números o **cualquiera con la tarjeta**) y agrega fotos, audios,
textos y chats de WhatsApp exportados ("Exportar chat" → "Sin archivos", un .txt). Sin video por ahora.

- **100 MB por recuerdo**, controlado en la base de datos (`controlar_espacio_recuerdo`), y hasta
  50 MB por archivo. Las fotos se achican en el navegador (1.600 px por lado) y se guardan en **WebP**;
  si el navegador no sabe crear WebP (algunos iPhone antiguos), quedan en JPG.
- La página se ve como un **mini perfil**: portada, foto principal en círculo y pestañas Fotos, Audios,
  Chats y Textos (solo las que tienen algo). La portada y la foto principal se eligen en tu espacio; la
  base revisa que sean fotos del mismo recuerdo (`validar_fotos_recuerdo`).
- Los archivos viven en el bucket **privado** `memories` (`<dueño>/<recuerdo>/...`). El navegador los
  sube directo a su carpeta; el servidor revisa que sean de verdad una foto, un audio o un chat antes
  de registrarlos. Al abrirlos se entregan con **enlaces que expiran en 60 minutos**.
- La clave se revisa en el servidor (`verificar_pin_recuerdo`, solo service role), con los mismos
  límites de intentos que la tarjeta de conductor.
- **Plazo: 3 años** desde que se deja lista la tarjeta (`memories.vence_at`, que el dueño puede leer
  pero no cambiar). Tu espacio avisa desde 60 días antes. Al vencer, la página deja de mostrarse.
- **Renovar**: en `/admin/tarjetas`, botón "Renovar 3 años" en la fila del recuerdo (función
  `renovar_recuerdo`, solo administración). Suma desde el vencimiento, o desde hoy si ya venció.
- **Borrado tras el plazo (manual por ahora)**: los archivos se conservan 90 días después del
  vencimiento. Para ver cuáles ya pasaron ese plazo, en el SQL Editor:
  `select tag_id, titulo, vence_at from memories where vence_at < now() - interval '90 days';`
  Bórralos desde Storage (carpeta del recuerdo) y luego la fila en `memories`.
- **Planes** (migración 0017, columna `tags.plan`): **Básico** 100 MB y chats solo texto; **Premium**
  250 MB y chats completos. El plan va en la tarjeta, así se marca al venderla, antes de que la dejen
  lista: botón "Pasar a Premium" / "Pasar a Básico" en `/admin/tarjetas` (para volver a Básico, lo
  guardado debe caber en 100 MB y no tener archivos de chats). El precio del Premium se pone en el
  producto `recuerdos-premium` de Supabase (queda inactivo hasta que lo actives).
- **Chat de WhatsApp completo**: se sube el .zip de "Exportar chat → Incluir archivos" (o el .txt de
  "Sin archivos"). El navegador lo abre, sube solo las fotos (achicadas a WebP), stickers y audios que el
  chat menciona, y la persona elige cuáles incluir. Los videos no se guardan. Esos archivos cuelgan de su
  chat (`memory_items.chat_id`, migración 0016): se ven solo dentro de la conversación, cuentan para los
  100 MB y se borran con el chat. Las notas de voz (Opus) suenan en iPhone desde iOS 18.4; en equipos más
  antiguos se ofrece descargarlas.
- "Descargar todo" arma un .zip en el navegador de la persona, con carpetas Fotos, Audios, Chats y Textos.
- Demo con la clave `123456` en `/demo/recuerdo`. El producto sigue sin precio hasta que se lo
  pongas en Supabase.

## Estructura

```
src/
  app/            Rutas. La carpeta entre paréntesis no cambia la URL.
                  (sitio)/  páginas públicas del negocio, con header, footer y botones flotantes
                  (cuenta)/ /ingresar y /mi-espacio ("tu espacio" del cliente)
                  (admin)/  /admin: panel de administración (lotes, tarjetas, ventas)
                  c/[slug]/ página pública de cada tarjeta
                  auth/     enlace del correo de ingreso
  proxy.ts        Renueva la sesión y protege /mi-espacio y /admin
  components/     Componentes (landing, layout, mockups, perfiles, theme, UI)
  config/         brand.ts (marca y WhatsApp), design-tokens.ts (colores), products.ts (catálogo; los precios se leen de la tabla products de Supabase)
  content/        Textos: FAQ y datos ficticios de las demos
  lib/            Utilidades: slugs seguros, formato CLP, JSON-LD, clientes de Supabase
supabase/
  migrations/     Esquema de base de datos con RLS
  seed.sql        Productos y versiones legales iniciales
  dev/            Scripts de apoyo: tarjeta de prueba y hacerme administrador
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
