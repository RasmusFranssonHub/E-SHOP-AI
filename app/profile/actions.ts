"use server";

import { revalidatePath } from "next/cache";
import { updateCurrentProfile } from "../../lib/profile";

export type ProfileFormState = {
  status: "idle" | "success" | "error";
  message: string;
};

export async function saveProfile(
  _previousState: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const fullName = formData.get("fullName");
  const address = formData.get("address");
  const postalCode = formData.get("postalCode");

  if (
    typeof fullName !== "string" ||
    typeof address !== "string" ||
    typeof postalCode !== "string"
  ) {
    return { status: "error", message: "Invalid profile details." };
  }

  if (!fullName.trim()) {
    return { status: "error", message: "Please enter your name." };
  }

  try {
    const updated = await updateCurrentProfile({
      fullName: fullName.trim(),
      address: address.trim(),
      postalCode: postalCode.trim(),
    });

    if (!updated) {
      return {
        status: "error",
        message: "Your session has expired. Please sign in again.",
      };
    }

    revalidatePath("/profile");
    return { status: "success", message: "Profile saved." };
  } catch (error) {
    console.error("Profile update failed.", error);
    return {
      status: "error",
      message: "Could not save your profile. Please try again.",
    };
  }
}