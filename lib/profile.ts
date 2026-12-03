import "server-only";

import { sql } from "./db";
import { createClient } from "./supabase/server";

type Profile = {
  full_name: string;
  address: string | null;
  postal_code: string | null;
};

type ProfileUpdate = {
  fullName: string;
  address: string;
  postalCode: string;
};

export async function getVerifiedUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error) {
    if (error.name === "AuthSessionMissingError") {
      return null;
    }

    console.error("Could not verify the session.", error.code, error.status);
    throw new Error("Could not verify the session.");
  }

  if (!data) {
    return null;
  }

  const userId = data.claims.sub;
  const email = data.claims.email;

  if (typeof userId !== "string" || typeof email !== "string") {
    throw new Error("The verified session is missing user details.");
  }

  return { userId, email };
}

export async function getCurrentProfile() {
  const user = await getVerifiedUser();

  if (!user) {
    return null;
  }

  const [profile] = await sql<Profile[]>`
    SELECT full_name, address, postal_code
    FROM public.profiles
    WHERE id = ${user.userId}
  `;

  if (!profile) {
    throw new Error("Profile not found for the signed-in user.");
  }

  return { ...profile, email: user.email };
}

export async function updateCurrentProfile(input: ProfileUpdate) {
  const user = await getVerifiedUser();

  if (!user) {
    return false;
  }

  const [profile] = await sql<{ id: string }[]>`
    UPDATE public.profiles
    SET full_name = ${input.fullName},
        address = ${input.address || null},
        postal_code = ${input.postalCode || null}
    WHERE id = ${user.userId}
    RETURNING id
  `;

  if (!profile) {
    throw new Error("Profile not found for the signed-in user.");
  }

  return true;
}