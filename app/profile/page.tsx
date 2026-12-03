import Link from "next/link";
import { redirect } from "next/navigation";
import AuthHeader from "../../components/AuthHeader";
import { getCurrentProfile } from "../../lib/profile";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login");
  }

  return (
    <div className="auth-page">
      <AuthHeader />

      <main className="auth-content">
        <h1>My profile</h1>

        <section className="profile-section" aria-labelledby="personal-details">
          <h2 id="personal-details">Personal details</h2>

          <dl className="profile-details">
            <div>
              <dt>Full name</dt>
              <dd>{profile.full_name || "Not provided"}</dd>
            </div>
            <div>
              <dt>Email</dt>
              <dd>{profile.email}</dd>
            </div>
            <div>
              <dt>Delivery address</dt>
              <dd>{profile.address || "Not provided"}</dd>
            </div>
            <div>
              <dt>Postal code</dt>
              <dd>{profile.postal_code || "Not provided"}</dd>
            </div>
          </dl>

          <ProfileForm
            fullName={profile.full_name}
            address={profile.address}
            postalCode={profile.postal_code}
          />
        </section>

        <section className="profile-section" aria-labelledby="order-history">
          <h2 id="order-history">Order history</h2>
          <p>Order history is not available yet.</p>
        </section>

        <p className="auth-footer">
          <Link href="/">Back to shop</Link>
        </p>
      </main>
    </div>
  );
}