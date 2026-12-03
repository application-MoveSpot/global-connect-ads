import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { forceRefreshSession, getOrRefreshSession } from "@/integrations/supabase/session";

// Uses a SECURITY DEFINER RPC so the full whitelist is never exposed:
// returns true if the whitelist is empty (open to all) or the user's
// email is in it, false otherwise.
async function checkBetaAccess(): Promise<boolean> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any).rpc("check_beta_access");
  if (error) {
    // On error, fail open so a DB hiccup never locks everyone out.
    console.error("BetaGuard: check_beta_access RPC error", error);
    return true;
  }
  return data === true;
}

export function BetaGuard({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"loading" | "allowed" | "waitlist">("loading");
  // Tracks whether the current "allowed" state was set solely because there was
  // no active session (fail-open for public pages). When true, a subsequent
  // SIGNED_IN event must trigger a real beta check instead of being skipped.
  const allowedFromNoSession = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const check = async (email: string | undefined) => {
      if (!email) {
        // Non connecté → laisser passer (les routes protégées gèrent leur propre auth)
        allowedFromNoSession.current = true;
        if (!cancelled) setStatus("allowed");
        return;
      }
      allowedFromNoSession.current = false;
      let allowed = await checkBetaAccess();
      // JWT can be stale after a redeploy or Supabase resume — the RPC gets a
      // null email from auth.jwt() and returns false even for whitelisted users.
      // Refresh once and retry before concluding the user is on the waitlist.
      if (!allowed) {
        const refreshed = await forceRefreshSession();
        if (refreshed) allowed = await checkBetaAccess();
      }
      if (cancelled) return;
      setStatus(allowed ? "allowed" : "waitlist");
    };

    getOrRefreshSession()
      .then((session) => {
        check(session?.user?.email?.toLowerCase());
      })
      .catch(() => {});

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      // TOKEN_REFRESHED: fired by our own refreshSession() call inside check().
      // Listening to it would re-trigger check() → refreshSession() → TOKEN_REFRESHED → ∞
      //
      // INITIAL_SESSION: the initial session is already handled by the
      // getOrRefreshSession() call above; re-running check() here is redundant.
      //
      // SIGNED_IN: normally fired by _recoverAndRefresh() on every tab-focus or
      // visibility-change when already authenticated — skipping it avoids a
      // redundant RPC on every tab switch. However, if the previous state was
      // "allowed" only because there was NO session (allowedFromNoSession), a
      // real user just signed in and we must run the beta check for the first time.
      if (event === "TOKEN_REFRESHED" || event === "INITIAL_SESSION") return;
      if (event === "SIGNED_IN" && !allowedFromNoSession.current) return;
      check(session?.user?.email?.toLowerCase());
    });

    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  if (status === "loading") return <>{children}</>;
  if (status === "waitlist") return <WaitlistPage />;
  return <>{children}</>;
}

function WaitlistPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center space-y-4">
        <div className="text-5xl">🚀</div>
        <h1 className="text-2xl font-bold text-foreground">MoveSpot arrive bientôt</h1>
        <p className="text-muted-foreground">
          La plateforme est en phase de lancement privé. Vous êtes sur liste d'attente — nous vous
          contacterons dès que votre accès est activé.
        </p>
        <p className="text-xs text-muted-foreground">
          Vous avez déjà un accès ?{" "}
          <button className="underline" onClick={() => supabase.auth.signOut()}>
            Changer de compte
          </button>
        </p>
      </div>
    </div>
  );
}
