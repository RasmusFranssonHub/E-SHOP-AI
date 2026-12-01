import Image from "next/image";
import Link from "next/link";
import AuthHeader from "../../components/AuthHeader";

export default function RegisterPage() {
  return (
    <div className="auth-page">
      <AuthHeader />

      <main className="auth-content">
        <h1>Create your account</h1>
        <p className="auth-notice">Registration is not available yet.</p>

        <form className="auth-form">
          <fieldset disabled>
            <div className="auth-field">
              <label htmlFor="register-name">Name</label>
              <input
                id="register-name"
                name="fullName"
                autoComplete="name"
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
              <span>CREATE ACCOUNT</span>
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
          <span>Already have an account?</span>
          <Link href="/login">Log in</Link>
        </p>
      </main>
    </div>
  );
}