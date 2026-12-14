import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { brand, instagramUrl, whatsappLink } from "@/config/brand";
import { products } from "@/config/products";

export function Footer() {
  return (
    <footer className="border-t border-border bg-[#070b17]">
      <div className="container-page grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Logo gradientId="logo-grad-footer" />
          <p className="mt-4 max-w-xs text-sm text-text-muted">{brand.tagline}</p>
          <p className="mt-2 text-sm text-text-muted">Envíos a todo Chile</p>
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
                Consentimiento de datos de salud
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
        <p className="container-page py-6 text-xs text-text-muted">
          © {brand.name}. Todos los derechos reservados. Precios en pesos chilenos (CLP), referenciales y sujetos a cambio.
        </p>
      </div>
    </footer>
  );
}
