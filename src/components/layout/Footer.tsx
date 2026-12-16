import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { ThemeControls } from "@/components/theme/ThemeControls";
import { brand, instagramUrl, whatsappLink } from "@/config/brand";
import { products } from "@/config/products";

const [anio] = brand.creadoEl.split("-");

export function Footer() {
  return (
    <footer className="border-t border-border bg-bg/70 backdrop-blur-sm">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo gradientId="logo-grad-footer" />
          <p className="mt-4 max-w-xs text-sm text-text-muted">{brand.tagline}</p>
          <p className="mt-2 text-sm text-text-muted">Entrega en mano en Los Álamos y comunas cercanas. Muy pronto, envíos a otras ciudades.</p>
          <p className="mt-2 text-sm text-text-muted">
            {brand.ciudad}, {brand.region}
          </p>
        </div>

        <nav aria-labelledby="footer-productos">
          <h2 id="footer-productos" className="text-sm font-semibold">
            Productos
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-text-muted">
            {products.map((p) => (
              <li key={p.slug}>
                <Link href={`/#producto-${p.slug}`} className="hover:text-text">
                  {p.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <nav aria-labelledby="footer-legal">
          <h2 id="footer-legal" className="text-sm font-semibold">
            Legal
          </h2>
          <ul className="mt-4 space-y-2.5 text-sm text-text-muted">
            <li>
              <Link href="/privacidad" className="hover:text-text">
                Política de privacidad
              </Link>
            </li>
            <li>
              <Link href="/terminos" className="hover:text-text">
                Términos y condiciones
              </Link>
            </li>
            <li>
              <Link href="/consentimiento" className="hover:text-text">
                Permiso para datos de salud
              </Link>
            </li>
          </ul>
        </nav>

        <div>
          <h2 className="text-sm font-semibold">Contacto</h2>
          <ul className="mt-4 space-y-2.5 text-sm text-text-muted">
            <li>
              <a href={`mailto:${brand.email}`} className="hover:text-text">
                {brand.email}
              </a>
            </li>
            <li>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="hover:text-text">
                WhatsApp
              </a>
            </li>
            <li>
              <a href={instagramUrl} target="_blank" rel="noopener noreferrer" className="hover:text-text">
                Instagram @{brand.instagram}
              </a>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-3 py-8 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-semibold">Apariencia del sitio</h2>
          <ThemeControls />
        </div>
      </div>
      <div className="border-t border-border">
        {/* pb extra en celular: deja espacio a los botones flotantes */}
        <div className="container-page space-y-1.5 pt-6 pb-36 text-xs leading-relaxed text-text-muted sm:pb-6 sm:pr-28">
          <p>
            © {anio} {brand.domain.charAt(0).toUpperCase() + brand.domain.slice(1)}, creado por {brand.creador}. Todos los derechos reservados. Hecho en Chile.
          </p>
          {(brand.titular || brand.rut || brand.domicilio) && (
            <p>
              Vende: {[brand.titular, brand.rut && `RUT ${brand.rut}`, brand.domicilio].filter(Boolean).join(" · ")}
            </p>
          )}
          <p>
            Precios en pesos chilenos, de referencia y sujetos a cambio. Conoce tus derechos como consumidor en{" "}
            <a href="https://www.sernac.cl" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-text">
              sernac.cl
            </a>
            .
          </p>
        </div>
      </div>
    </footer>
  );
}
