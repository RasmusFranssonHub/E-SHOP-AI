import Image from "next/image";
import Link from "next/link";
import AuthHeader from "../../components/AuthHeader";

export default function LoginPage() {
  return (
    <div className="auth-page">
      <AuthHeader />

      <main className="auth-content">
        <h1>Log in to your account</h1>
        <p className="auth-notice">Login is not available yet.</p>

        <form className="auth-form">
          <fieldset disabled>
            <div className="auth-field">
              <label htmlFor="login-email">Email</label>
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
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

            <button className="auth-submit" type="submit" disabled>
              <span>LOG IN</span>
              <Image
                src="/icons/arrow-right.svg"
                alt=""
                width={44}
                height={22}
              />
            </button>
          </fieldset>
        </form>

        <p className="auth-footer">
          <span>Don&apos;t have an account?</span>
          <Link href="/register">Register here!</Link>
        </p>
      </main>
    </div>
  );
}