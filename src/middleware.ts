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
  const isChangePasswordRoute = pathname.startsWith('/auth/change-password');

  if ((isOpsRoute || isAccountRoute) && !user) {
    const loginUrl = request.nextUrl.clone();
    loginUrl.pathname = '/login';
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  if (user && (isOpsRoute || pathname === '/login' || pathname === '/signup')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('must_change_password, app_role')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.must_change_password && !isChangePasswordRoute) {
      const resetUrl = request.nextUrl.clone();
      resetUrl.pathname = '/auth/change-password';
      return NextResponse.redirect(resetUrl);
    }

    if (isOpsRoute && !profile?.app_role) {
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

    const nextParam = request.nextUrl.searchParams.get('next') || '';
    const allowLoginSwitch = pathname === '/login' && nextParam.startsWith('/ops/notices') && !profile?.app_role;
    if ((pathname === '/login' || pathname === '/signup') && !profile?.must_change_password && !allowLoginSwitch) {
      const destUrl = request.nextUrl.clone();
      destUrl.pathname = profile?.app_role ? '/ops' : '/account';
      return NextResponse.redirect(destUrl);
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
  matcher: ['/ops/:path*', '/account/:path*', '/login', '/signup', '/auth/change-password'],
};
