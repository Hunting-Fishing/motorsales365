#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
# Uses the repository's pinned TypeScript after dependency install; global tsc is a fallback.
TSC="./node_modules/.bin/tsc"
if [ ! -x "$TSC" ]; then TSC="$(command -v tsc)"; fi
OUT=".parts-test-build"
mkdir -p "$OUT"
"$TSC" src/lib/parts-readiness.ts src/data/parts-launch.ts --target ES2022 --module commonjs --lib ES2022,ES2022.Intl,DOM --strict --skipLibCheck --outDir "$OUT" --rootDir src
printf '{"type":"commonjs"}\n' > "$OUT/package.json"
node --test tests/parts-readiness.test.mjs
