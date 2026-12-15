#!/usr/bin/env node
/**
 * Arma la "vitrina" de Keztap para GitHub Pages.
 *
 * GitHub Pages solo publica archivos fijos (no tiene servidor), así que la
 * vitrina incluye la página principal, los ejemplos y los textos legales,
 * pero NO el ingreso, "tu espacio" ni las páginas /c/[slug].
 *
 * Uso (lo ejecuta .github/workflows/pages.yml, sobre una copia limpia):
 *   node scripts/github-pages.mjs preparar   → antes de `next build`
 *   node scripts/github-pages.mjs completar  → después de `next build`
 *
 * "preparar" BORRA carpetas del proyecto. Por seguridad solo corre dentro de
 * GitHub Actions, salvo que se agregue --forzar (solo en una copia de prueba).
 */
import fs from "node:fs";
import path from "node:path";

const raiz = process.cwd();
const paso = process.argv[2];

/** Rutas que necesitan servidor y no existen en la vitrina. */
const rutasConServidor = ["src/app/(cuenta)", "src/app/(admin)", "src/app/auth", "src/app/c", "src/proxy.ts"];

/** Rutas de metadata que con `output: "export"` deben declararse fijas. */
const rutasMetadata = ["src/app/opengraph-image.tsx", "src/app/sitemap.ts", "src/app/robots.ts"];

function preparar() {
  if (process.env.GITHUB_ACTIONS !== "true" && !process.argv.includes("--forzar")) {
    console.error("Este paso borra carpetas: solo corre en GitHub Actions (o con --forzar en una copia).");
    process.exit(1);
  }
  for (const ruta of rutasConServidor) {
    fs.rmSync(path.join(raiz, ruta), { recursive: true, force: true });
    console.log(`fuera de la vitrina: ${ruta}`);
  }
  for (const ruta of rutasMetadata) {
    const archivo = path.join(raiz, ruta);
    fs.appendFileSync(archivo, '\nexport const dynamic = "force-static";\n');
  }
}

/**
 * Next guarda los datos de navegación como carpetas
 * (`__next.X/demo/tarjeta/__PAGE__.txt`), pero el navegador los pide con
 * puntos (`__next.X.demo.tarjeta.__PAGE__.txt`). Vercel traduce eso; GitHub
 * Pages no, así que copiamos cada archivo con el nombre que pide el navegador.
 */
function completar() {
  const salida = path.join(raiz, "out");
  if (!fs.existsSync(salida)) {
    console.error("No existe la carpeta out/: primero ejecuta next build.");
    process.exit(1);
  }
  let copias = 0;
  const recorrer = (dir) => {
    for (const entrada of fs.readdirSync(dir, { withFileTypes: true })) {
      const ruta = path.join(dir, entrada.name);
      if (!entrada.isDirectory()) continue;
      if (entrada.name.startsWith("__next.")) {
        const aplanar = (sub, prefijo) => {
          for (const e of fs.readdirSync(sub, { withFileTypes: true })) {
            const r = path.join(sub, e.name);
            const nombre = `${prefijo}.${e.name}`;
            if (e.isDirectory()) aplanar(r, nombre);
            else {
              fs.copyFileSync(r, path.join(dir, nombre));
              copias++;
            }
          }
        };
        aplanar(ruta, entrada.name);
      } else {
        recorrer(ruta);
      }
    }
  };
  recorrer(salida);

  // La imagen para compartir sale sin extensión y GitHub Pages la entrega
  // como archivo genérico; WhatsApp y otras redes podrían no mostrarla.
  // La copiamos como .png y actualizamos las páginas que la mencionan.
  const og = path.join(salida, "opengraph-image");
  if (fs.existsSync(og) && fs.statSync(og).isFile()) {
    fs.copyFileSync(og, path.join(salida, "opengraph-image.png"));
    const htmls = [];
    const buscarHtml = (dir) => {
      for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const r = path.join(dir, e.name);
        if (e.isDirectory()) buscarHtml(r);
        else if (e.name.endsWith(".html")) htmls.push(r);
      }
    };
    buscarHtml(salida);
    for (const html of htmls) {
      const texto = fs.readFileSync(html, "utf8");
      const nuevo = texto.replaceAll("/opengraph-image?", "/opengraph-image.png?");
      if (nuevo !== texto) fs.writeFileSync(html, nuevo);
    }
  }

  // Evita que GitHub Pages ignore la carpeta _next (por empezar con "_").
  fs.writeFileSync(path.join(salida, ".nojekyll"), "");
  console.log(`vitrina lista: ${copias} archivos de navegación copiados`);
}

if (paso === "preparar") preparar();
else if (paso === "completar") completar();
else {
  console.error("Uso: node scripts/github-pages.mjs preparar|completar");
  process.exit(1);
}
