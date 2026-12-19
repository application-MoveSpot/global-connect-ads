# Skills du compte à remplacer par ceux du dépôt

Date : 19/12/2026. Dépôt : `.claude/skills/<nom>/SKILL.md` (branche `main`).
Copies du compte : `~/.claude/skills/<nom>/SKILL.md`.

## Pourquoi
Les copies du compte sont chargées en priorité pour certains agents (constaté pour `/prospection`).
Elles sont plus anciennes : **aucune n'a le bloc « Mentions légales » ni le bloc « RGPD »**.

## À remplacer (21 skills)

Tous ces skills existent dans le dépôt avec les deux blocs. Le contenu propre à la copie du compte
a été vérifié : il n'y a **rien à perdre**, sauf indication.

| Skill | Mentions légales | RGPD | Remarque |
|---|---|---|---|
| accueil | manquant | manquant | |
| avocat | manquant | manquant | |
| brand-content | manquant | manquant | |
| comptable | manquant | manquant | |
| cybersec | manquant | manquant | |
| fiscal | manquant | manquant | |
| gardien | manquant | manquant | le dépôt a en plus le volet `/gardien donnees` (intégrité des données) |
| growth | manquant | manquant | |
| juridique | manquant | manquant | |
| manager | manquant | manquant | |
| marketing | manquant | manquant | |
| mediateur | manquant | manquant | |
| ops | manquant | manquant | |
| physicien | manquant | manquant | |
| porte-parole | manquant | manquant | |
| prospection | manquant | manquant | le dépôt reprend les règles anti-invention (PR n°721 à fusionner avant de remplacer) |
| rh | manquant | manquant | **la copie du compte est l'ancienne version (recrutement, salariés)**. La version du dépôt est recentrée sur les indépendants : MoveSpot ne recrute pas |
| secretaire | manquant | manquant | |
| seo | manquant | manquant | |
| sourcier | manquant | manquant | |
| support | manquant | manquant | |

## À ne pas toucher
- `session-start-hook` : skill générique (hooks de démarrage), absent du dépôt, sans lien avec MoveSpot.
- Les skills de la plateforme (artefacts, navigateur, documents, etc.) : ne sont pas à toi.

## Comment faire (deux possibilités)
1. **Supprimer** les 21 copies du compte : les versions du dépôt sont alors chargées automatiquement. C'est le plus simple et c'est durable.
2. **Les remplacer** : copier chaque `SKILL.md` du dépôt par-dessus la copie du compte.

Dans les deux cas, fais-le **après** la fusion de la PR n°721 (checklist de `/prospection`).

## Vérification après remplacement
Lancer `/prospection` puis `/fiscal` et vérifier que la fin du texte contient les sections
« RGPD (obligatoire) » puis « Mentions légales (obligatoire) ».
