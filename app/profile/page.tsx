import Link from "next/link";

export default function ProfilePage() {
  return (
    <main>
      <h1>My profile</h1>
      <p>Profile functionality is not available yet.</p>

      <form>
        <fieldset disabled>
          <legend>Personal details</legend>

          <p>
            <label htmlFor="fullName">Full name</label>
            <br />
            <input id="fullName" name="fullName" autoComplete="name" />
          </p>

          <p>
            <label htmlFor="email">Email</label>
            <br />
            <input id="email" name="email" type="email" autoComplete="email" />
          </p>

          <p>
            <label htmlFor="address">Delivery address</label>
            <br />
            <input id="address" name="address" autoComplete="street-address" />
          </p>

          <p>
            <label htmlFor="postalCode">Postal code</label>
            <br />
            <input id="postalCode" name="postalCode" autoComplete="postal-code" />
          </p>

          <button type="submit">Save changes</button>
        </fieldset>
      </form>

      <h2>Order history</h2>
      <p>Order history is not available yet.</p>
      <Link href="/login">Go to login</Link>
    </main>
  );
}