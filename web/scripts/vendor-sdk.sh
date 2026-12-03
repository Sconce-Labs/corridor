#!/usr/bin/env bash
# Vendor a built @corridor/verify into web/vendor/corridor-verify.
#   scripts/vendor-sdk.sh <corridor-sdk checkout> 
# The SDK isn't on npm yet, and installing it from git would need an install
# script, which npm now blocks by default. So the site pins a built copy and
# records the commit it came from. Re-run after an SDK change.
set -euo pipefail
SDK=${1:?path to a corridor-sdk checkout}
OUT="$(cd "$(dirname "$0")/.." && pwd)/vendor/corridor-verify"
(cd "$SDK" && npm ci --no-audit --no-fund >/dev/null && npm run build >/dev/null)
rm -rf "$OUT"; mkdir -p "$OUT"
cp -r "$SDK/dist" "$OUT/dist"
find "$OUT/dist" -name '*.test.*' -delete
node -e '
const fs = require("fs");
const p = JSON.parse(fs.readFileSync(process.argv[1] + "/package.json", "utf8"));
const keep = { name: p.name, version: p.version, type: p.type, main: p.main, types: p.types,
  exports: p.exports, dependencies: p.dependencies, license: p.license,
  sdkCommit: process.argv[2] };
fs.writeFileSync(process.argv[3] + "/package.json", JSON.stringify(keep, null, 2) + "\n");
' "$SDK" "$(git -C "$SDK" rev-parse HEAD)" "$OUT"
cp "$SDK/LICENSE" "$OUT/" 2>/dev/null || true
echo "vendored @corridor/verify at $(git -C "$SDK" rev-parse --short HEAD)"
