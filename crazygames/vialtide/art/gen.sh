#!/usr/bin/env bash
# Usage: gen.sh <name> <prompt-file>  — one Codex image per call, copied to art/raw/<name>.png
set -u
NAME="$1"; PROMPT_FILE="$2"
ROOT="$(cd "$(dirname "$0")" && pwd)"
mkdir -p "$ROOT/raw"
MARK="$ROOT/raw/.mark-$NAME"; touch "$MARK"; sleep 1
PROMPT="Use your image generation tool to create exactly ONE image. Do not write code, do not edit files. $(cat "$PROMPT_FILE")"
codex exec --skip-git-repo-check -s workspace-write "$PROMPT" > "$ROOT/raw/$NAME.log" 2>&1
SRC=$(find "$HOME/.codex/generated_images" -name '*.png' -newer "$MARK" -printf '%T@ %p\n' 2>/dev/null | sort -n | tail -1 | cut -d' ' -f2-)
rm -f "$MARK"
if [ -z "$SRC" ]; then echo "FAIL $NAME"; exit 1; fi
cp "$SRC" "$ROOT/raw/$NAME.png"; echo "OK $NAME <- $SRC"
