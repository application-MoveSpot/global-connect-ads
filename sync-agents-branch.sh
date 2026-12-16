#!/bin/bash
# sync-agents-branch.sh
# Synchronise .claude/skills/ vers la branche agents du repo.
# Usage : bash sync-agents-branch.sh
# À lancer depuis la racine du repo global-connect-ads.

set -e

REPO_ROOT="$(git rev-parse --show-toplevel)"
SKILLS_DIR="$REPO_ROOT/.claude/skills"
WORK_DIR="/tmp/agents-sync-$$"
BRANCH="agents"

echo "▶ Synchronisation .claude/skills/ → branche $BRANCH"

# Préparer un répertoire de travail propre
mkdir -p "$WORK_DIR"
cd "$WORK_DIR"

# Cloner uniquement la branche agents (shallow)
git clone --depth 1 --branch "$BRANCH" \
  "$(git -C "$REPO_ROOT" remote get-url origin)" . 2>/dev/null

# Supprimer les anciens dossiers skill (pas sync.sh ni README.md)
find . -maxdepth 1 -mindepth 1 -type d ! -name ".git" -exec rm -rf {} + 2>/dev/null || true

# Copier les skills depuis .claude/skills/ en structure plate
COPIED=0
for skill_dir in "$SKILLS_DIR"/*/; do
  skill=$(basename "$skill_dir")
  [ -f "$skill_dir/SKILL.md" ] || continue
  mkdir -p "$skill"
  cp "$skill_dir/SKILL.md" "$skill/SKILL.md"
  COPIED=$((COPIED + 1))
done

echo "  ✅ $COPIED skills copiés"

# Commit et push si des changements existent
git add -A
if git diff --cached --quiet; then
  echo "  ℹ️  Aucun changement à pousser"
else
  TIMESTAMP=$(date '+%Y-%m-%d %H:%M')
  git commit -m "sync: mise à jour agents ($COPIED skills) — $TIMESTAMP"
  git push origin "$BRANCH"
  echo "  ✅ Branche $BRANCH mise à jour"
fi

# Nettoyage
cd "$REPO_ROOT"
rm -rf "$WORK_DIR"
echo "▶ Terminé"
