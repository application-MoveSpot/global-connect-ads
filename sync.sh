#!/bin/bash
# sync.sh — Installe les agents MoveSpot dans ~/.claude/skills/
# Usage : bash sync.sh
# Auto-usage via hook Claude Code settings.json

set -e

REPO_URL="https://github.com/application-MoveSpot/movespot-agents.git"
CLONE_DIR="/tmp/movespot-agents"
TARGET_DIR="$HOME/.claude/skills"

# Clone ou pull
if [ -d "$CLONE_DIR/.git" ]; then
  cd "$CLONE_DIR" && git pull --quiet 2>/dev/null || true
else
  git clone --depth 1 --quiet "$REPO_URL" "$CLONE_DIR" 2>/dev/null
fi

# Copie des skills
mkdir -p "$TARGET_DIR"
for skill_dir in "$CLONE_DIR"/*/; do
  skill=$(basename "$skill_dir")
  if [ -f "$skill_dir/SKILL.md" ]; then
    mkdir -p "$TARGET_DIR/$skill"
    cp "$skill_dir/SKILL.md" "$TARGET_DIR/$skill/SKILL.md"
  fi
done

echo "✅ Agents MoveSpot synchronisés dans $TARGET_DIR"
