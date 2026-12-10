import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

// NOTE: if your Next.js version warns that "middleware" is deprecated,
// rename this file to src/proxy.ts and the function to `proxy`.
export async function middleware(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
