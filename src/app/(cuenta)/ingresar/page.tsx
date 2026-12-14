import type { Metadata } from "next";
import { Suspense } from "react";
import { Notice } from "@/components/ui/Field";
import { brand } from "@/config/brand";
import { hasSupabaseEnv } from "@/lib/env";
import { safeNext } from "@/lib/safe-next";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = {
  title: "Entra a tu espacio",
  description: `Entra a tu espacio de ${brand.name} con tu cuenta de Google.`,
  alternates: { canonical: "/ingresar" },
};

export default function IngresarPage({ searchParams }: PageProps<"/ingresar">) {
  return (
    <section className="mx-auto w-full max-w-md px-4 pt-10 pb-16 sm:pt-16">
      <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">Entra a tu espacio</h1>
      <p className="mt-3 text-text-muted">
        Aquí completas los datos de tu tarjeta y decides qué se muestra. Entra con tu cuenta de Google: sin
        contraseñas nuevas que recordar.
      </p>
      <div className="mt-8 rounded-[1.75rem] border border-border bg-surface/80 p-5 backdrop-blur sm:p-7">
        <Suspense fallback={<FormSkeleton />}>
          <LoginLoader searchParams={searchParams} />
        </Suspense>
      </div>
    </section>
  );
}

async function LoginLoader({ searchParams }: Pick<PageProps<"/ingresar">, "searchParams">) {
  const sp = await searchParams;
  if (!hasSupabaseEnv()) {
    return (
      <Notice tone="info">
        El ingreso todavía no está disponible. Inténtalo de nuevo en un momento.
        {process.env.NODE_ENV === "development" && (
          <span className="mt-2 block text-text-muted">
            (Aviso para desarrollo: falta conectar Supabase en el archivo .env.local. Revisa el README.)
          </span>
        )}
      </Notice>
    );
  }
  return <LoginForm next={safeNext(sp.next)} errorCode={typeof sp.error === "string" ? sp.error : undefined} />;
}

function FormSkeleton() {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="h-4 w-24 rounded bg-surface-2" />
      <div className="h-12 rounded-xl bg-surface-2" />
      <div className="h-5 w-3/4 rounded bg-surface-2" />
      <div className="h-13 rounded-full bg-surface-2" />
    </div>
  );
}
