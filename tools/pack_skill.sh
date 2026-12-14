#!/usr/bin/env bash
# Package this folder as a Claude skill (.skill zip). Large media stay in the git repo only.
#   bash tools/pack_skill.sh [out/3d-story-teller.skill]
set -e
OUT=${1:-out/3d-story-teller.skill}
ROOT=$(cd "$(dirname "$0")/.." && pwd)
TMP=$(mktemp -d); mkdir -p "$TMP/3d-story-teller"
tar -C "$ROOT" --exclude=./node_modules --exclude=./out --exclude=./.git --exclude="*.mp4" --exclude=./bpyenv -cf - . | tar -C "$TMP/3d-story-teller" -xf -
mkdir -p "$(dirname "$OUT")"; OUTABS=$(cd "$(dirname "$OUT")" && pwd)/$(basename "$OUT")
(cd "$TMP" && rm -f "$OUTABS" && zip -qr "$OUTABS" 3d-story-teller)
echo "wrote $OUT ($(du -h "$OUTABS" | cut -f1))"
