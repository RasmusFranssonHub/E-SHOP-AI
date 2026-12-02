"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        setErrorMessage("Kunde inte logga in. Kontrollera din e-post och ditt lösenord.");
        return;
      }

      router.push("/");
      router.refresh();
    } catch (error) {
      console.error("Login request failed.", error);
      setErrorMessage("Något gick fel. Försök igen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Logga in</h1>

      <form onSubmit={handleSubmit}>
        <fieldset disabled={loading}>
          <legend>Inloggningsuppgifter</legend>

          <p>
            <label htmlFor="email">E-postadress</label>
            <br />
            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </p>

          <p>
            <label htmlFor="password">Lösenord</label>
            <br />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />
          </p>

          <button type="submit">
            {loading ? "Loggar in..." : "Logga in"}
          </button>
        </fieldset>

        {errorMessage && <p role="alert">{errorMessage}</p>}
      </form>

      <p>
        Har du inget konto? <Link href="/register">Skapa konto</Link>
      </p>
    </main>
  );
}