import { SiteChrome } from "@/components/layout/SiteChrome";
import { ButtonLink } from "@/components/ui/Button";

export default function NotFound() {
  return (
    <SiteChrome>
      <div className="container-page flex min-h-[70vh] flex-col items-center justify-center pt-24 text-center">
        <p className="font-display text-6xl font-bold">
          <span className="text-accent">404</span>
        </p>
        <h1 className="mt-4 font-display text-2xl font-bold">No encontramos esta página</h1>
        <p className="mt-2 text-text-muted">Puede que el enlace esté mal escrito o ya no exista.</p>
        <ButtonLink href="/" className="mt-8">
          Volver al inicio
        </ButtonLink>
      </div>
    </SiteChrome>
  );
}
