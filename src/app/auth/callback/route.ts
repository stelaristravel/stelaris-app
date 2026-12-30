import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { finishGoogleSignIn } from "@/features/auth/server";

// Google sends people back here.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  redirect(await finishGoogleSignIn(params.get("code"), params.get("next")));
}
