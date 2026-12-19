import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

// Règle commune à tous les agents : mention légale courte + EI + renvoi vers /mentions-legales.
// Ce test échoue si un skill perd ou modifie le bloc standard.
const BLOCK = `Tout contenu destiné au public (page, e-mail, PDF, deck, vidéo, publication, facture, contrat) porte
\`MoveSpot EI · SIREN 804 671 444 · Baie-Mahault\`. MoveSpot est un entrepreneur individuel : jamais « société », « SAS » ni « salariés ».
Texte complet : page \`/mentions-legales\`, résumé dans le skill \`movespot-project\`. Ne jamais
l'inventer ni l'omettre ; une information absente est \`[À CONFIRMER]\`. Support non public (analyse
interne, code) : sans objet.`;

const ROOT = ".claude/skills";
const skills = readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .map((d) => d.name);

test("il existe des skills à contrôler", () => {
  assert.ok(skills.length > 50);
});

for (const name of skills) {
  test(`skill ${name} : mention légale conforme`, () => {
    const text = readFileSync(join(ROOT, name, "SKILL.md"), "utf8");
    if (name === "movespot-project") {
      // Référence : tableau complet des mentions + renvoi vers la source unique.
      assert.ok(text.includes("MoveSpot EI · SIREN 804 671 444 · Baie-Mahault"));
      assert.ok(text.includes("/mentions-legales"));
      return;
    }
    assert.ok(
      text.includes(BLOCK),
      `${name} : bloc « Mentions légales (obligatoire) » absent ou modifié`,
    );
  });
}
