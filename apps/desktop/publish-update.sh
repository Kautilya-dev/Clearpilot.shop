#!/usr/bin/env bash
# Publishes only the latest desktop installer and manifest to the release repository.
set -euo pipefail

cd "$(dirname "$0")"

REPO="${CLEARPILOT_UPDATE_REPO:-git@github.com:kkollu99-ux/cleapilot.exe.git}"
VERSION="$(node -p "require('./package.json').version")"
FILE="ClearPilot Setup ${VERSION}.exe"

# Git Bash/WSL on Windows may not see the SSH key managed by Windows OpenSSH.
if [ -x /mnt/c/Windows/System32/OpenSSH/ssh.exe ]; then
  export GIT_SSH_COMMAND=/mnt/c/Windows/System32/OpenSSH/ssh.exe
fi

[ -f "dist/${FILE}" ] || { echo "dist/${FILE} not found - build first"; exit 1; }

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

git -C "$WORK" init -q -b main
git -C "$WORK" remote add origin "$REPO"
git -C "$WORK" config user.name "$(git config user.name || echo 'ClearPilot Release')"
git -C "$WORK" config user.email "$(git config user.email || echo 'release@clearpilot.local')"
cp "dist/${FILE}" "$WORK/"
printf '{\n  "version": "%s",\n  "file": "%s"\n}\n' "$VERSION" "$FILE" > "$WORK/latest.json"
git -C "$WORK" add -A
git -C "$WORK" commit -q -m "Release desktop v${VERSION}"
GIT_TERMINAL_PROMPT=0 git -C "$WORK" push --force origin main

echo "Published v${VERSION}: ${FILE}"
