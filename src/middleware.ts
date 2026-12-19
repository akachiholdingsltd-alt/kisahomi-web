import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey || url.includes('your-project-id')) {
    return NextResponse.next();
  }

  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const pathname = request.nextUrl.pathname;
  const isOpsRoute = pathname.startsWith('/ops');
  const isAccountRoute = pathname.startsWith('/account');
  const isPartnerRoute = pathname.startsWith('/partner');
  const isFarmHandRoute = pathname.startsWith('/farm-hand');
  const isChangePasswordRoute = pathname.startsWith('/auth/change-password');

  if ((isOpsRoute || isAccountRoute || isPartnerRoute || isFarmHandRoute) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  // NOTE: Never auto-redirect away from /login or /signup!
  // That allows users to freely switch between different accounts (e.g. Retailer vs Consumer).
  if (user && isOpsRoute) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('must_change_password, app_role, is_active')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.must_change_password && !isChangePasswordRoute) {
      const resetUrl = request.nextUrl.clone();
      resetUrl.pathname = '/auth/change-password';
      return NextResponse.redirect(resetUrl);
    }

    if (profile?.is_active === false) {
      const loginUrl = request.nextUrl.clone();
      loginUrl.pathname = '/login';
      loginUrl.searchParams.set('suspended', '1');
      return NextResponse.redirect(loginUrl);
    }

    if (profile?.app_role === 'farm_hand') {
      const handUrl = request.nextUrl.clone();
      handUrl.pathname = '/farm-hand';
      return NextResponse.redirect(handUrl);
    }

    if (!profile?.app_role) {
      if (pathname.startsWith('/ops/notices')) {
        const loginUrl = request.nextUrl.clone();
        loginUrl.pathname = '/login';
        loginUrl.searchParams.set('next', pathname);
        return NextResponse.redirect(loginUrl);
      }
      const accountUrl = request.nextUrl.clone();
      accountUrl.pathname = '/account';
      return NextResponse.redirect(accountUrl);
    }
  }

  if (isChangePasswordRoute && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: ['/ops/:path*', '/account/:path*', '/partner/:path*', '/farm-hand/:path*', '/auth/change-password'],
};
