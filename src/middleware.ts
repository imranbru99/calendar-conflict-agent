import { NextResponse, type NextRequest } from "next/server";
import { COOKIE, readSession } from "@/lib/jwt";

const PROTECTED = [
  "/dashboard",
  "/week",
  "/calendars",
  "/events",
  "/conflicts",
  "/profile",
  "/notifications",
  "/admin",
  "/api/events",
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(COOKIE)?.value;
  const session = token ? await readSession(token) : null;
  const needsAuth = PROTECTED.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  if (needsAuth && !session) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  if (session && (pathname === "/login" || pathname === "/register")) {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (session && pathname.startsWith("/admin") && session.role === "USER") {
    const url = request.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = "error=" + encodeURIComponent("That area is for staff and administrators.");
    return NextResponse.redirect(url);
  }

  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|brand/|uploads/).*)"],
};
