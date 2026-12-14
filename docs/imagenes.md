# Imágenes pendientes

Hoy la página usa ilustraciones marcadas como "Imagen referencial · reemplazar".
Esta lista dice qué imágenes faltan, de qué tamaño y dónde van.

## Recomendación: reales o con IA

- **Productos (las 4 tarjetas de producto): mejor fotos reales.** Una imagen hecha con IA puede mostrar
  un producto distinto al que la persona recibe (color, terminación, tamaño). Eso choca con la regla de no prometer de más.
  Si se usa IA para esto, que sea solo mientras llegan las fotos reales.
- **Personas y escenas (casos de uso, "Tu círculo"): la IA sirve bien.** Conviene evitar caras que se parezcan
  a personas conocidas y no mostrar marcas reales (logos de autos, celulares, ropa).

## 1. Fotos de producto (lo más urgente)

| Producto | Archivo sugerido | Qué mostrar |
|---|---|---|
| Tarjeta de presentación | `public/productos/tarjeta.webp` | La tarjeta sobre una mesa, junto a un celular que muestra una página de contacto. |
| Pulsera SOS | `public/productos/pulsera-sos.webp` | La pulsera en una muñeca, ojalá de un adulto mayor o de un niño. |
| Tarjeta de conductor | `public/productos/conductor.webp` | La tarjeta o el sticker dentro de un auto, cerca del parabrisas o la guantera. |
| Recuerdos | `public/productos/recuerdos.webp` | Un llavero en manos de alguien, con un ambiente familiar y cálido. |

- **Formato:** horizontal 4:3, de 1600 × 1200 px, en WebP (o JPG) y de menos de 300 KB cada una.
- **Cómo se ponen:** deja el archivo en `public/productos/` y escribe la ruta en `image` dentro de
  `src/config/products.ts`. Por ejemplo: `image: "/productos/tarjeta.webp"`. La ilustración desaparece sola.

## 2. Personas (opcional, para cercanía)

La guía de voz (CLAUDE.md §5.7) pide imágenes con personas, no solo dispositivos.
Hoy no hay espacios para ellas, así que hay que agregarlos cuando estén las fotos. Candidatos:

- **Casos de uso:** 5 escenas: un adulto mayor caminando, un encuentro en un evento, un auto en la carretera,
  una familia escuchando un audio y un niño en la playa. Formato 4:3, 1200 × 900 px.
- **"Tu círculo":** una foto pequeña para el centro, en lugar de "Tú". Cuadrada, 400 × 400 px.

## Ejemplos de instrucciones para IA

Escríbelas en español o en inglés y ajusta el estilo a gusto:

- Foto realista de una tarjeta de presentación blanca y minimalista sobre una mesa de madera clara.
  Junto a ella, un celular sin marca visible. Luz natural suave, fondo limpio, estilo fotografía de producto.
- Foto realista de la muñeca de un adulto mayor con una pulsera de silicona lisa.
  Parque chileno de fondo, desenfocado. Luz de tarde, cálida y cercana.
- Foto realista de una familia chilena en un living, escuchando un audio en un celular, emocionada.
  Luz cálida, sin marcas visibles.

En todas, agrega: "sin texto, sin logos, sin marcas".
