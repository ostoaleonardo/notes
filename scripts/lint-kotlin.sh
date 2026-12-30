#!/usr/bin/env bash
set -euo pipefail

KTLINT_VERSION="1.8.0"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
CACHE="$ROOT/node_modules/.cache/ktlint"
BINARY="$CACHE/ktlint-$KTLINT_VERSION"

if command -v ktlint >/dev/null 2>&1; then
  KTLINT="ktlint"
else
  if [ ! -x "$BINARY" ]; then
    mkdir -p "$CACHE"
    curl -sSLo "$BINARY" "https://github.com/ktlint/ktlint/releases/download/$KTLINT_VERSION/ktlint"
    chmod +x "$BINARY"
  fi
  KTLINT="$BINARY"
fi

cd "$ROOT"
"$KTLINT" "$@" "packages/repository-engine/android/src/**/*.kt" "apps/mobile/plugins/native-widgets/kotlin/*.kt"
