// app/api/auth/callback/route.ts
// Next.js Route Handler — intercepts GitHub's OAuth redirect before the rewrite proxy.
// Calls FastAPI server-to-server, receives the JWT, sets the HttpOnly cookie, then
// redirects the browser to /dashboard. This keeps cookie management on the Next.js
// origin (localhost:3000) regardless of where the FastAPI container is running.

import { NextRequest, NextResponse } from "next/server";

const INTERNAL_API_URL =
  process.env.INTERNAL_API_URL ?? "http://localhost:8000";

const JWT_MAX_AGE = 60 * 60 * 24 * 7; // 7 days in seconds

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");

  if (!code) {
    return NextResponse.redirect(new URL("/login?error=missing_code", request.url));
  }

  let token: string;

  try {
    const res = await fetch(
      `${INTERNAL_API_URL}/api/auth/callback?code=${encodeURIComponent(code)}`,
      { cache: "no-store" }
    );

    if (!res.ok) {
      const body = await res.text();
      console.error("[auth/callback] FastAPI error:", res.status, body);
      return NextResponse.redirect(new URL("/login?error=auth_failed", request.url));
    }

    const data = await res.json();
    token = data.token;
  } catch (err) {
    console.error("[auth/callback] Failed to reach FastAPI:", err);
    return NextResponse.redirect(new URL("/login?error=server_error", request.url));
  }

  const response = NextResponse.redirect(new URL("/dashboard", request.url));

  response.cookies.set("access_token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false, // set true in production (HTTPS)
    maxAge: JWT_MAX_AGE,
    path: "/",
  });

  return response;
}
