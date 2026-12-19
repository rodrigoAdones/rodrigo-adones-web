#!/usr/bin/env bash
# Installs the harness adapters into the folders Claude Code and GitHub read.
# The source of truth is harness/adapters/; .claude/ and .github/ are generated copies.
# Usage: bash harness/scripts/install-adapters.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p .claude/agents .claude/skills .github/workflows
cp harness/adapters/claude-code/settings.json .claude/settings.json
cp harness/adapters/claude-code/agents/*.md .claude/agents/
# Skills are whole folders (SKILL.md plus helper files); replace each one so removed files do not linger.
for skill in harness/adapters/claude-code/skills/*/; do
  [ -d "$skill" ] || continue
  name="$(basename "$skill")"
  rm -rf ".claude/skills/${name}"
  cp -R "$skill" ".claude/skills/${name}"
done
cp harness/adapters/github/workflows/*.yml .github/workflows/
chmod +x harness/scripts/*.sh
echo "Adapters installed into .claude/ and .github/"
