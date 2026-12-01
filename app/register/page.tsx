import Link from "next/link";

export default function RegisterPage() {
  return (
    <main>
      <h1>Skapa konto</h1>
      <p>Registreringen är inte aktiverad ännu.</p>

      <form>
        <fieldset disabled>
          <legend>Kontouppgifter</legend>

          <p>
            <label htmlFor="full-name">Namn</label>
            <br />
            <input id="full-name" name="fullName" autoComplete="name" required />
          </p>

          <p>
            <label htmlFor="email">E-postadress</label>
            <br />
            <input id="email" name="email" type="email" autoComplete="email" required />
          </p>

          <p>
            <label htmlFor="password">Lösenord</label>
            <br />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="new-password"
              required
            />
          </p>

          <button type="submit">Skapa konto</button>
        </fieldset>
      </form>

      <p>
        Har du redan ett konto? <Link href="/login">Logga in</Link>
      </p>
    </main>
  );
}