"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "../../lib/supabase/client";

export default function ForgotPasswordPage() {
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function requestReset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    setLoading(true);
    setSent(false);
    setErrorMessage("");

    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin + "/auth/callback?flow=recovery",
      });

      if (error?.status === 429) {
        setErrorMessage("För många försök just nu. Vänta en stund och försök igen.");
      } else if (error && error.code !== "user_not_found") {
        setErrorMessage("Återställningsmejlet kunde inte skickas just nu. Försök igen senare.");
      } else {
        setSent(true);
      }
    } catch {
      setErrorMessage("Något gick fel. Försök igen senare.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <main className="auth-content">
        <h1>Glömt lösenord?</h1>
        <form className="auth-form" onSubmit={requestReset}>
          <fieldset disabled={loading}>
            <div className="auth-field">
              <label htmlFor="recovery-email">E-post</label>
              <input id="recovery-email" name="email" type="email" autoComplete="email" required />
            </div>
            <button className="auth-submit" type="submit">
              {loading ? "Skickar…" : "Skicka återställningslänk"}
            </button>
          </fieldset>
          {sent && (
            <p className="auth-status" role="status">
              Om adressen är registrerad får du en återställningslänk. Öppna den i samma webbläsare.
            </p>
          )}
          {errorMessage && <p className="auth-status" role="alert">{errorMessage}</p>}
        </form>
        <p className="auth-footer"><Link href="/login">Tillbaka till inloggningen</Link></p>
      </main>
    </div>
  );
}
