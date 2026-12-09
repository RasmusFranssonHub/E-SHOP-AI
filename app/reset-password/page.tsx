import Link from "next/link";
import { redirect } from "next/navigation";
import PasswordInput from "../../components/PasswordInput";
import { createClient } from "../../lib/supabase/server";

async function updatePassword(formData: FormData) {
  "use server";

  const password = formData.get("password");
  const confirmation = formData.get("confirmation");
  if (typeof password !== "string" || password.length < 6 || password !== confirmation) {
    redirect("/reset-password?error=password");
  }

  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) redirect("/reset-password?error=link");

  const { error } = await supabase.auth.updateUser({ password });
  if (error) redirect("/reset-password?error=update");

  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const canUpdate = Boolean(user) && error !== "link";

  return (
    <div className="auth-page">
      <main className="auth-content">
        <h1>Välj ett nytt lösenord</h1>
        {canUpdate ? (
          <form className="auth-form" action={updatePassword}>
            <fieldset>
              <div className="auth-field">
                <label htmlFor="new-password">Nytt lösenord</label>
                <PasswordInput id="new-password" name="password" autoComplete="new-password" minLength={6} required />
              </div>
              <div className="auth-field">
                <label htmlFor="confirm-password">Upprepa lösenordet</label>
                <PasswordInput id="confirm-password" name="confirmation" autoComplete="new-password" minLength={6} required />
              </div>
              <button className="auth-submit" type="submit">Spara lösenord</button>
            </fieldset>
            {error === "password" && (
              <p className="auth-status" role="alert">Ange samma lösenord i båda fälten, med minst sex tecken.</p>
            )}
            {error === "update" && (
              <p className="auth-status" role="alert">Lösenordet kunde inte sparas. Prova ett annat lösenord.</p>
            )}
          </form>
        ) : (
          <p role="alert">Återställningslänken är ogiltig eller har gått ut. Begär en ny länk och öppna den i samma webbläsare.</p>
        )}
        <p className="auth-footer"><Link href="/forgot-password">Begär en ny länk</Link></p>
      </main>
    </div>
  );
}
