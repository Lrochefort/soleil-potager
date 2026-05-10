#!/bin/bash
set -e
cd /workspaces/soleil-potager

echo "=== 1. Unstage node_modules ==="
git restore --staged node_modules/ 2>/dev/null || true

echo "=== 2. Revert node_modules changes ==="
git checkout -- node_modules/ 2>/dev/null || true

echo "=== 3. Remove node_modules from git tracking ==="
git rm -r --cached node_modules/ 2>/dev/null || true

echo "=== 4. Reinstall with pnpm ==="
pnpm install

echo "=== Done ==="
