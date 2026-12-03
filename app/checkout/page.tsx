import { redirect } from "next/navigation";
import { getCurrentProfile } from "../../lib/profile";
import CheckoutForm from "./checkout-form";

export default async function CheckoutPage() {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login?next=checkout");

  return <CheckoutForm profile={profile} />;
}
