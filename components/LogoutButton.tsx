"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../lib/supabase/client";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleLogout() {
    setErrorMessage("");
    setLoading(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signOut({ scope: "local" });

      if (error) {
        console.error("Logout failed.", error.code, error.status);
        setErrorMessage("Det gick inte att logga ut. Försök igen.");
        return;
      }

    router.push("/login");
    router.refresh();
      } catch (error) {
      console.error("Logout request failed.", error);
      setErrorMessage("Något gick fel. Försök igen.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-header__logout">
      <button type="button" onClick={handleLogout} disabled={loading}>
        {loading ? "LOGGING OUT…" : "LOG OUT"}
      </button>
      {errorMessage && <p role="alert">{errorMessage}</p>}
    </div>
  );
}