"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import AuthHeader from "../../components/AuthHeader";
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
    <div className="auth-page">
      <AuthHeader />

      <main className="auth-content">
        <h1>Create your account</h1>

        <form className="auth-form" onSubmit={handleSubmit}>
          <fieldset disabled={loading}>
            <div className="auth-field">
              <label htmlFor="register-name">Name</label>
              <input
                id="register-name"
                name="fullName"
                autoComplete="name"
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="register-email">Email</label>
              <input
                id="register-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="register-password">Password</label>
              <div className="auth-input-wrap">
                <input
                  id="register-password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={6}
                  required
                />
                <span className="auth-password-toggle" aria-hidden="true">
                  <Image
                    src="/icons/eye-open.svg"
                    alt=""
                    width={24}
                    height={24}
                  />
                </span>
              </div>
            </div>

            <button className="auth-submit" type="submit">
              <span>{loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}</span>
              <Image
                src="/icons/arrow-right.svg"
                alt=""
                width={44}
                height={22}
              />
            </button>
          </fieldset>

          {errorMessage && (
            <p className="auth-status" role="alert">
              {errorMessage}
            </p>
          )}
          {statusMessage && (
            <p className="auth-status" role="status">
              {statusMessage}
            </p>
          )}
        </form>

        <p className="auth-footer">
          <span>Already have an account?</span>
          <Link href="/login">Log in</Link>
        </p>
      </main>
    </div>
  );
}
