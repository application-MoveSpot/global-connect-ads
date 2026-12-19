import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Règle commune à tous les agents : RGPD (minimisation, masquage, IA, droits, violation).
// Ce test échoue si un skill perd ou modifie le bloc standard.
const BLOCK = `Tout agent qui touche à des données personnelles (clients, chauffeurs, propriétaires, prestataires,
prospects) applique le RGPD. Source unique : page \`/confidentialite\` (\`src/routes/confidentialite.tsx\`).
- **Minimisation** : ne lire, produire ou conserver que le strict nécessaire ; aucune donnée personnelle réelle dans un commit, une PR, un log ou un livrable public.
- **Masquage** : e-mail = 3 premiers caractères + \`***@\` + domaine ; jamais de téléphone, plaque, IBAN ni pièce d'identité en clair.
- **Services externes et IA** : aucune donnée personnelle envoyée à un tiers ou à un LLM sans \`sanitizePII()\` ; aucune donnée client pour entraîner un modèle.
- **Finalité et prospection** : pas de réutilisation hors finalité ; démarchage limité aux coordonnées professionnelles publiques, source indiquée, désinscription immédiate.
- **Droits** (accès, rectification, effacement, portabilité, opposition) : renvoyer vers \`/confidentialite\` et \`/suppression-compte\` ; ne jamais refuser ni contourner une demande.
- **Violation** : toute fuite suspectée est signalée aussitôt au fondateur (notification CNIL sous 72 h : sa décision).
- Information absente (durée, destinataire, contact) : \`[À CONFIRMER]\`, ne jamais l'inventer.`;

const ROOT = ".claude/skills";
const skills = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

test("il existe des skills à contrôler", () => {
  assert.ok(skills.length > 50);
});

for (const name of skills) {
  test(`skill ${name} : bloc RGPD conforme`, () => {
    const text = readFileSync(join(ROOT, name, "SKILL.md"), "utf8");
    if (name === "movespot-project") {
      assert.ok(text.includes("## RGPD — obligatoire pour tous les agents"));
      assert.ok(text.includes("/confidentialite"));
      return;
    }
    assert.ok(text.includes(BLOCK), `${name} : bloc « RGPD (obligatoire) » absent ou modifié`);
  });
}

test("CLAUDE.md contient la règle RGPD", () => {
  assert.ok(readFileSync("CLAUDE.md", "utf8").includes("### RGPD (tous les agents)"));
});
