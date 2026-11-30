import Link from "next/link";

export default function LoginPage() {
  return (
    <main>
      <h1>Logga in</h1>
      <p>Inloggningen är inte aktiverad ännu.</p>

      <form>
        <fieldset disabled>
          <legend>Inloggningsuppgifter</legend>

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
              autoComplete="current-password"
              required
            />
          </p>

          <button type="submit">Logga in</button>
        </fieldset>
      </form>

      <p>
        Har du inget konto? <Link href="/register">Skapa konto</Link>
      </p>
    </main>
  );
}