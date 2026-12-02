import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "../../lib/profile";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  return (
    <main>
      <h1>My profile</h1>

      <h2>Personal details</h2>
      <dl>
        <dt>Full name</dt>
        <dd>{profile.full_name || "Not provided"}</dd>

        <dt>Email</dt>
        <dd>{profile.email}</dd>

        <dt>Delivery address</dt>
        <dd>{profile.address || "Not provided"}</dd>

        <dt>Postal code</dt>
        <dd>{profile.postal_code || "Not provided"}</dd>
      </dl>

      <ProfileForm
        fullName={profile.full_name}
        address={profile.address}
        postalCode={profile.postal_code}
      />

      <h2>Order history</h2>
      <p>Order history is not available yet.</p>

      <Link href="/">Back to home</Link>
    </main>
  );
}