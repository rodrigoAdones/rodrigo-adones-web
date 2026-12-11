#!/usr/bin/env bash
# Installs the harness adapters into the folders Claude Code and GitHub read.
# The source of truth is harness/adapters/; .claude/ and .github/ are generated copies.
# Usage: bash harness/scripts/install-adapters.sh
set -euo pipefail
cd "$(dirname "$0")/../.."
mkdir -p .claude/agents .github/workflows
cp harness/adapters/claude-code/settings.json .claude/settings.json
cp harness/adapters/claude-code/agents/*.md .claude/agents/
cp harness/adapters/github/workflows/*.yml .github/workflows/
chmod +x harness/scripts/*.sh
echo "Adapters installed into .claude/ and .github/"
