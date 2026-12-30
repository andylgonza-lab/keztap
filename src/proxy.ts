import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/safe-next";
import { SLUG_PATTERN } from "@/lib/slug";

/**
 * Proxy (antes "middleware"): corre antes de cada página de la cuenta.
 *   1. Renueva la sesión de Supabase (cookies) si está por vencer, también
 *      en /c/[slug] cuando quien abre la tarjeta tiene sesión.
 *   2. Si no hay sesión y se pide /mi-espacio o /admin, manda a /ingresar.
 *   3. Si ya hay sesión y se abre /ingresar, manda a /mi-espacio.
 *
 * Es solo un control "optimista": cada página y cada acción vuelve a
 * verificar la sesión en el servidor, y la base de datos (RLS) decide
 * qué datos ve cada persona.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // /c/[slug]: página pública. Las direcciones mal formadas reciben un 404
  // real sin tocar la base de datos. Si quien la abre no tiene sesión, sigue
  // directo. Si tiene sesión (la dueña), se renueva aquí: la página la usa
  // para abrir sin clave la tarjeta de conductor y los recuerdos propios, y
  // una página no puede guardar la sesión renovada. Sin esto, pasada una hora
  // la sesión vencía en /c/ y se pedía la clave igual (o se cerraba la sesión).
  if (pathname.startsWith("/c/")) {
    const slug = pathname.slice(3).replace(/\/$/, "");
    if (!SLUG_PATTERN.test(slug)) return NextResponse.rewrite(new URL("/no-encontrado", request.url));
    const conSesion = request.cookies.getAll().some((c) => c.name.startsWith("sb-") && c.name.includes("-auth-token"));
    if (!conSesion) return NextResponse.next();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  // Sin Supabase configurado, las páginas muestran su propio aviso.
  if (!url || !key) return NextResponse.next({ request });

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // Importante: no poner código entre createServerClient y getClaims().
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  if (!signedIn && (pathname.startsWith("/mi-espacio") || pathname === "/admin" || pathname.startsWith("/admin/"))) {
    const to = request.nextUrl.clone();
    to.pathname = "/ingresar";
    to.search = `?next=${encodeURIComponent(pathname + search)}`;
    return withCookies(NextResponse.redirect(to), response);
  }

  if (signedIn && pathname === "/ingresar") {
    const next = safeNext(request.nextUrl.searchParams.get("next"));
    return withCookies(NextResponse.redirect(new URL(next, request.url)), response);
  }

  return response;
}

/** Copia las cookies de sesión renovadas a una redirección. */
function withCookies(redirect: NextResponse, from: NextResponse) {
  for (const cookie of from.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // Solo las páginas de la cuenta, el panel y /c/: la landing no lo necesita.
  matcher: ["/mi-espacio/:path*", "/admin/:path*", "/ingresar", "/auth/:path*", "/c/:path*"],
};
