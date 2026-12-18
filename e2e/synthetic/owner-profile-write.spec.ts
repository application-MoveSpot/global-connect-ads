import { expect, test } from "@playwright/test";

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Variable manquante : ${name}`);
  return value;
}

// Une clé Supabase ne contient que A-Z a-z 0-9 . _ - : on retire tout autre caractère collé avec le
// secret (largeur nulle, retour à la ligne interne, guillemets typographiques…), interdit dans un
// en-tête HTTP. Seuls les codes Unicode retirés sont signalés, jamais la valeur.
function headerSafe(name: string, value: string): string {
  const removed = [...value].filter((c) => !/[A-Za-z0-9._-]/.test(c));
  if (removed.length === 0) return value;
  const codes = removed
    .slice(0, 10)
    .map((c) => `U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}`);
  console.warn(
    `${name} : ${removed.length} caractère(s) parasite(s) retiré(s) (${codes.join(", ")}). Recréer le secret sans ces caractères.`,
  );
  return value.replace(/[^A-Za-z0-9._-]/g, "");
}

// Rejoue l'écriture que fait l'inscription propriétaire (upsert de owner_profiles avec les
// colonnes de consentement) avec un compte dédié et déjà confirmé. Un upsert sur la même
// ligne ne crée ni compte, ni e-mail, ni donnée supplémentaire à chaque passage.
test("sonde synthétique : connexion, écriture du profil propriétaire, relecture", async ({
  request,
}) => {
  const baseUrl = required("VITE_SUPABASE_URL").replace(/\/$/, "");
  const anonKey = headerSafe(
    "VITE_SUPABASE_PUBLISHABLE_KEY",
    required("VITE_SUPABASE_PUBLISHABLE_KEY"),
  );
  const email = required("SYNTHETIC_EMAIL");
  const password = required("SYNTHETIC_PASSWORD");

  const login = await request.post(`${baseUrl}/auth/v1/token?grant_type=password`, {
    headers: { apikey: anonKey },
    data: { email, password },
  });
  expect(login.status(), "connexion du compte synthétique").toBe(200);
  const session = (await login.json()) as { access_token: string; user: { id: string } };
  const userId = session.user.id;

  const headers = { apikey: anonKey, Authorization: `Bearer ${session.access_token}` };
  const now = new Date().toISOString();

  const upsert = await request.post(`${baseUrl}/rest/v1/owner_profiles?on_conflict=user_id`, {
    headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" },
    data: {
      user_id: userId,
      full_name: "SYNTHETIC PROBE",
      terms_accepted_at: now,
      terms_version: "2026-11",
      privacy_accepted_at: now,
      privacy_version: "2026-11",
      marketing_consent: false,
      marketing_consent_at: null,
    },
  });
  expect(upsert.status(), `écriture owner_profiles : ${await upsert.text()}`).toBeLessThan(300);

  const read = await request.get(
    `${baseUrl}/rest/v1/owner_profiles?user_id=eq.${userId}&select=marketing_consent,terms_accepted_at`,
    { headers },
  );
  expect(read.status(), "lecture owner_profiles").toBe(200);
  const rows = (await read.json()) as { terms_accepted_at: string | null }[];
  expect(rows, "le profil synthétique doit exister").toHaveLength(1);
  expect(rows[0]!.terms_accepted_at, "consentement CGU enregistré").toBeTruthy();
});
