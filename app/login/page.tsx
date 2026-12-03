"use client";

import Image from "next/image";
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

      const next = new URLSearchParams(window.location.search).get("next");
      router.push(next === "checkout" ? "/checkout" : next === "orders" ? "/profile/orders" : next === "profile" ? "/profile" : "/");
      router.refresh();
    } catch (error) {
      console.error("Login request failed.", error);
      setErrorMessage("Något gick fel. Försök igen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">


      <main className="auth-content">
        <h1>Log in to your account</h1>

        <form className="auth-form" onSubmit={handleSubmit}>
          <fieldset disabled={loading}>
            <div className="auth-field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>

            <div className="auth-field">
              <label htmlFor="login-password">Password</label>
              <div className="auth-input-wrap">
                <input
                  id="login-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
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
              <span>{loading ? "LOGGING IN..." : "LOG IN"}</span>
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
        </form>

        <p className="auth-footer">
          <span>Don&apos;t have an account?</span>
          <Link href="/register">Register here!</Link>
        </p>
      </main>
    </div>
  );
}
