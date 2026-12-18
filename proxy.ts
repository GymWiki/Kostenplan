import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const protectedPrefixes = ["/dashboard", "/onboarding", "/voorbeeld", "/probeer/importeren", "/admin"];
const authRoutes = ["/login", "/registreren"];

export default async function proxy(request: NextRequest) {
  // Interne stijlgids-QA-route: geen auth-gerelateerd gedrag nodig (geen
  // protected/auth-prefix hierboven raakt 'm toch), en zo blijft de pagina
  // ook renderbaar zonder Supabase-omgevingsvariabelen.
  if (request.nextUrl.pathname.startsWith("/stijlgids")) {
    return NextResponse.next({ request });
  }

  // Het uitproberen zonder account (/probeer) werkt volledig in de browser en
  // raakt Supabase niet. Alleen het overnemen na het inloggen vraagt een sessie.
  const pad = request.nextUrl.pathname;
  // De embed op de website van een hovenier raakt geen sessie en mag dus nooit
  // op Supabase Auth wachten.
  if (pad.startsWith("/embed/")) {
    return NextResponse.next({ request });
  }
  // Online offerte voor de klant (/o/[token]) en de printpagina voor de PDF: publiek, geen sessie nodig.
  if (pad.startsWith("/o/") || pad.startsWith("/f/") || pad.startsWith("/offerte-print/")) {
    return NextResponse.next({ request });
  }
  if (pad.startsWith("/demo/") || ((pad === "/probeer" || pad.startsWith("/probeer/")) && !pad.startsWith("/probeer/importeren"))) {
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          for (const { name, value } of cookiesToSet) {
            request.cookies.set(name, value);
          }
          response = NextResponse.next({ request });
          for (const { name, value, options } of cookiesToSet) {
            response.cookies.set(name, value, options);
          }
        },
      },
    }
  );

  // getUser() (not getSession()) revalidates the token against the Auth
  // server, which is required to decide access here.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  // Hele padsegmenten: "/voorbeeld" mag niet ook "/voorbeelden-rekentools" (publiek) beschermen.
  const isProtected = protectedPrefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
  const isAuthRoute = authRoutes.includes(path);

  if (isProtected && !user) {
    const loginUrl = new URL("/login", request.nextUrl);
    loginUrl.searchParams.set("next", path);
    return NextResponse.redirect(loginUrl);
  }

  if (isAuthRoute && user) {
    return NextResponse.redirect(new URL("/dashboard", request.nextUrl));
  }

  return response;
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
