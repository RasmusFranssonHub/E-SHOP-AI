"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase/client";

export default function RegisterPage() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (!fullName.trim()) {
      setErrorMessage("Ange ditt namn.");
      return;
    }

    setLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });

      if (error) {
        console.error("Registration failed.", error.code, error.status);
        setErrorMessage("Kunde inte skapa konto. Kontrollera dina uppgifter och försök igen.");
        return;
      }

      if (data.session) {
        setStatusMessage(
          "Kontot skapades och du är inloggad. Kontrollera inställningen för e-postbekräftelse i Supabase.",
        );
      } else {
        setStatusMessage(
          "Om registreringen lyckades, kontrollera din e-post för en bekräftelselänk.",
        );
      }
    } catch (error) {
      console.error("Registration request failed.", error);
      setErrorMessage("Något gick fel. Försök igen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <h1>Skapa konto</h1>

      <form onSubmit={handleSubmit}>
        <fieldset disabled={loading}>
          <legend>Kontouppgifter</legend>

          <p>
            <label htmlFor="full-name">Namn</label>
            <br />
            <input
              id="full-name"
              name="fullName"
              autoComplete="name"
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
            />
          </p>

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
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={6}
              required
            />
          </p>

          <button type="submit">
            {loading ? "Skapar konto..." : "Skapa konto"}
          </button>
        </fieldset>

        {errorMessage && <p role="alert">{errorMessage}</p>}
        {statusMessage && <p role="status">{statusMessage}</p>}
      </form>

      <p>
        Har du redan ett konto? <Link href="/login">Logga in</Link>
      </p>
    </main>
  );
}