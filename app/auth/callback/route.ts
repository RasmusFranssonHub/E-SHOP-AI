import { NextResponse } from "next/server";
import { createClient } from "../../../lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");

  const recovery = requestUrl.searchParams.get("flow") === "recovery";
  const invalidRecovery = () =>
    NextResponse.redirect(new URL("/reset-password?error=link", requestUrl.origin));

  if (!code) {
    if (recovery) return invalidRecovery();
    return new NextResponse(
      "Bekräftelselänken är ogiltig. Försök registrera dig igen.",
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.exchangeCodeForSession(code);

  if (recovery) {
    if (error) return invalidRecovery();
    return NextResponse.redirect(new URL("/reset-password", requestUrl.origin));
  }

  if (error) {
    console.error("Email confirmation failed.", error.code, error.status);
    return new NextResponse(
      "Kontot kunde inte bekräftas. Försök igen.",
      { status: 400 },
    );
  }

  return NextResponse.redirect(new URL("/", requestUrl.origin));
}