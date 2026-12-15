#!/usr/bin/env bash
# 3D-Story-Teller installer for macOS / Linux — one copy of the repo, linked into every coding agent you use.
#
#   curl -fsSL https://raw.githubusercontent.com/cjavenue/3D-Story-Teller/main/install.sh | bash
#   curl -fsSL https://raw.githubusercontent.com/cjavenue/3D-Story-Teller/main/install.sh | bash -s -- --agents claude,codex,cursor
#   ./install.sh --all            every supported agent
#   ./install.sh --project        into the current project (.claude/skills, .agents/skills, .github/skills, ...)
#   ./install.sh --uninstall      remove the links (keeps the repo copy)
#
# Options: --agents a,b,c | --all | --project | --copy (copy instead of symlink) | --dir PATH (repo copy, default ~/.3d-story-teller)
#          --source URL_OR_PATH (git source) | --no-npm | --uninstall | --list | -h
set -euo pipefail

NAME="3d-story-teller"
SRC="https://github.com/cjavenue/3D-Story-Teller.git"
DIR="${ST_HOME:-$HOME/.3d-story-teller}"
AGENTS=""; ALL=0; PROJECT=0; COPY=0; NPM=1; UNINSTALL=0; LIST=0

# agent -> user-scope skills folder (paths follow each agent's docs and the open skills CLI table)
user_path() {
  case "$1" in
    claude)      echo "$HOME/.claude/skills" ;;
    codex)       echo "$HOME/.agents/skills" ;;          # Codex CLI / IDE / app (also read by other .agents-compatible tools)
    gemini)      echo "$HOME/.gemini/skills" ;;
    copilot)     echo "$HOME/.copilot/skills" ;;
    cursor)      echo "$HOME/.cursor/skills" ;;
    windsurf)    echo "$HOME/.codeium/windsurf/skills" ;;
    cline)       echo "$HOME/.cline/skills" ;;
    roo)         echo "$HOME/.roo/skills" ;;
    kilo)        echo "$HOME/.kilocode/skills" ;;
    goose)       echo "$HOME/.config/goose/skills" ;;
    amp)         echo "$HOME/.config/agents/skills" ;;
    opencode)    echo "$HOME/.config/opencode/skills" ;;
    kiro)        echo "$HOME/.kiro/skills" ;;
    junie)       echo "$HOME/.junie/skills" ;;
    droid)       echo "$HOME/.factory/skills" ;;
    antigravity) echo "$HOME/.gemini/antigravity/skills" ;;
    *) return 1 ;;
  esac
}
# agent -> project-scope skills folder
proj_path() {
  case "$1" in
    claude) echo ".claude/skills" ;; codex|amp|opencode) echo ".agents/skills" ;; gemini) echo ".gemini/skills" ;;
    copilot) echo ".github/skills" ;; cursor) echo ".cursor/skills" ;; windsurf) echo ".windsurf/skills" ;; cline) echo ".cline/skills" ;;
    roo) echo ".roo/skills" ;; kilo) echo ".kilocode/skills" ;; goose) echo ".goose/skills" ;; kiro) echo ".kiro/skills" ;;
    junie) echo ".junie/skills" ;; droid) echo ".factory/skills" ;; antigravity) echo ".agent/skills" ;; *) return 1 ;;
  esac
}
# folder whose presence means the agent is installed
marker() {
  case "$1" in
    claude) echo "$HOME/.claude" ;; codex) echo "$HOME/.codex" ;; gemini) echo "$HOME/.gemini" ;; copilot) echo "$HOME/.copilot" ;;
    cursor) echo "$HOME/.cursor" ;; windsurf) echo "$HOME/.codeium/windsurf" ;; cline) echo "$HOME/.cline" ;; roo) echo "$HOME/.roo" ;;
    kilo) echo "$HOME/.kilocode" ;; goose) echo "$HOME/.config/goose" ;; amp) echo "$HOME/.config/amp" ;; opencode) echo "$HOME/.config/opencode" ;;
    kiro) echo "$HOME/.kiro" ;; junie) echo "$HOME/.junie" ;; droid) echo "$HOME/.factory" ;; antigravity) echo "$HOME/.gemini/antigravity" ;;
  esac
}
ALL_AGENTS="claude codex gemini copilot cursor windsurf cline roo kilo goose amp opencode kiro junie droid antigravity"

say()  { printf '\033[1m%s\033[0m\n' "$*"; }
warn() { printf '\033[33m! %s\033[0m\n' "$*" >&2; }
die()  { printf '\033[31mx %s\033[0m\n' "$*" >&2; exit 1; }

while [ $# -gt 0 ]; do
  case "$1" in
    --agents) AGENTS="${2//,/ }"; shift ;;
    --all) ALL=1 ;;
    --project) PROJECT=1 ;;
    --copy) COPY=1 ;;
    --dir) DIR="$2"; shift ;;
    --source) SRC="$2"; shift ;;
    --no-npm) NPM=0 ;;
    --uninstall) UNINSTALL=1 ;;
    --list) LIST=1 ;;
    -h|--help) sed -n '2,13p' "$0" 2>/dev/null || true; exit 0 ;;
    *) die "unknown option $1 (try --help)" ;;
  esac; shift
done

if [ "$LIST" = 1 ]; then
  for a in $ALL_AGENTS; do printf '%-12s %-40s %s\n' "$a" "$(user_path "$a")" "$([ -d "$(marker "$a")" ] && echo detected || echo -)"; done; exit 0
fi

# choose agents
if [ "$ALL" = 1 ]; then AGENTS="$ALL_AGENTS"
elif [ -z "$AGENTS" ]; then
  for a in $ALL_AGENTS; do [ -d "$(marker "$a")" ] && AGENTS="$AGENTS $a"; done
  [ -z "$AGENTS" ] && AGENTS="claude codex"
fi
for a in $AGENTS; do user_path "$a" >/dev/null || die "unknown agent '$a' (use --list)"; done

target_dir() { if [ "$PROJECT" = 1 ]; then echo "$PWD/$(proj_path "$1")"; else user_path "$1"; fi; }

if [ "$UNINSTALL" = 1 ]; then
  for a in $AGENTS; do t="$(target_dir "$a")/$NAME"
    if [ -L "$t" ] || [ -d "$t" ]; then rm -rf "$t"; say "removed $t"; fi
  done
  say "Repo copy kept at $DIR (delete it yourself if you want)."; exit 0
fi

# 1) get or update the repo
command -v git >/dev/null || die "git is required"
if [ -d "$DIR/.git" ]; then say "Updating $DIR"; git -C "$DIR" pull --ff-only --quiet || warn "could not fast-forward; keeping current copy"
elif [ -d "$SRC" ] && [ ! -d "$SRC/.git" ]; then mkdir -p "$DIR"; cp -R "$SRC/." "$DIR/"
else say "Cloning into $DIR"; git clone --depth 1 --quiet "$SRC" "$DIR"; fi
[ -f "$DIR/SKILL.md" ] || die "no SKILL.md in $DIR"

# 2) dependencies for the tools
if [ "$NPM" = 1 ]; then
  if command -v npm >/dev/null; then say "Installing npm dependencies"; (cd "$DIR" && npm install --no-audit --no-fund --loglevel=error) || warn "npm install failed — run it later in $DIR"
  else warn "Node.js/npm not found — install Node 18+ and run 'npm install' in $DIR to use the tools"; fi
fi
command -v ffmpeg >/dev/null || warn "ffmpeg not found — needed for video renders"

# 3) link (or copy) into each agent
for a in $AGENTS; do
  base="$(target_dir "$a")"; t="$base/$NAME"; mkdir -p "$base"
  if [ -e "$t" ] && [ ! -L "$t" ]; then mv "$t" "$t.bak.$(date +%Y%m%d%H%M%S)"; warn "backed up existing $t"; fi
  rm -f "$t"
  if [ "$COPY" = 1 ]; then cp -R "$DIR" "$t"; else ln -s "$DIR" "$t"; fi
  printf '  %-12s -> %s\n' "$a" "$t"
done

say "Done. 3D-Story-Teller is installed for:$(printf ' %s' $AGENTS)"
echo "Check:  node $DIR/tests/run.mjs        Update: re-run this installer        Remove: install.sh --uninstall"
