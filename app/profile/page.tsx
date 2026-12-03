import { redirect } from "next/navigation";
import AccountLayout from "./account-layout";
import { getCurrentProfile } from "../../lib/profile";
import ProfileForm from "./ProfileForm";

export default async function ProfilePage() {
  const profile = await getCurrentProfile();

  if (!profile) {
    redirect("/login?next=profile");
  }

  return (
    <AccountLayout active="profile">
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

    </AccountLayout>
  );
}