import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { openEmailLink } from "@/features/auth/server";

// Where the links in the confirmation and reset emails land (supabase/templates).
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  redirect(await openEmailLink(params.get("token_hash"), params.get("type")));
}

// Without this, Next.js answers HEAD with GET, and a mail scanner checking the link would use it up.
export const HEAD = () => new Response(null);
