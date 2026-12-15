# Install 3D-Story-Teller

3D-Story-Teller is an [Agent Skill](https://agentskills.io) (`SKILL.md` + scripts), so the same folder works in every agent that reads skills. After installing, run `npm install` once in the repo copy (the installers do this for you) and check with `node tests/run.mjs`.

**Needs:** git · Node 18+ · Chrome or Chromium · ffmpeg · (optional) Blender 4.2–5.x

## One line, every agent you have

| System | Command |
|---|---|
| macOS / Linux | `curl -fsSL https://raw.githubusercontent.com/cjavenue/3D-Story-Teller/main/install.sh \| bash` |
| Windows (PowerShell) | `irm https://raw.githubusercontent.com/cjavenue/3D-Story-Teller/main/install.ps1 \| iex` |

The installer keeps one copy in `~/.3d-story-teller`, runs `npm install`, and links it into the skills folder of every agent it finds. Choose agents yourself with `bash -s -- --agents claude,codex,cursor` (PowerShell: `-Agents claude,codex,cursor`), all of them with `--all`, the current project with `--project`, real copies with `--copy`, and remove the links with `--uninstall`. `--list` shows what it detects. Re-run it to update.

Agents the installer knows: `claude codex gemini copilot cursor windsurf cline roo kilo goose amp opencode kiro junie droid antigravity`.

## Universal skill installers
```bash
npx skills add cjavenue/3D-Story-Teller                        # Vercel skills CLI: pick agents interactively
npx skills add cjavenue/3D-Story-Teller -g -a claude-code -a codex -a cursor -y
gh skill install cjavenue/3D-Story-Teller 3d-story-teller      # GitHub CLI 2.90+
```
These copy only the skill folder; run `npm install` inside the installed folder before using the tools.

## Per agent

### Claude (claude.ai, desktop and mobile apps)
1. Download `3d-story-teller.zip` from the [latest release](https://github.com/cjavenue/3D-Story-Teller/releases/latest).
2. In Claude: **Customize → Skills → + → Upload a skill**, choose the zip. (Team/Enterprise owners can provision it for everyone in Organization settings.)
Skills need code execution turned on.

### Claude Code
```bash
# as a plugin (updates with /plugin)
/plugin marketplace add cjavenue/3D-Story-Teller
/plugin install 3d-story-teller@3d-story-teller

# or as a personal skill
git clone https://github.com/cjavenue/3D-Story-Teller ~/.claude/skills/3d-story-teller && (cd ~/.claude/skills/3d-story-teller && npm install)
# or for one project: clone into .claude/skills/3d-story-teller
```

### OpenAI Codex (CLI, IDE extension, app)
```bash
git clone https://github.com/cjavenue/3D-Story-Teller ~/.agents/skills/3d-story-teller && (cd ~/.agents/skills/3d-story-teller && npm install)
# per repository: .agents/skills/3d-story-teller
```
Mention it with `$3d-story-teller`, or let Codex pick it from the description. Restart Codex if it does not appear.

### Gemini CLI
```bash
gemini extensions install https://github.com/cjavenue/3D-Story-Teller   # loads GEMINI.md → SKILL.md
# or as a skill
git clone https://github.com/cjavenue/3D-Story-Teller ~/.gemini/skills/3d-story-teller
```

### GitHub Copilot (agent mode, CLI, coding agent)
```bash
gh skill install cjavenue/3D-Story-Teller 3d-story-teller
# or: ~/.copilot/skills/3d-story-teller (personal) · .github/skills/3d-story-teller (repository)
```

### Cursor
`~/.cursor/skills/3d-story-teller` (personal) or `.cursor/skills/3d-story-teller` (project), or `npx skills add cjavenue/3D-Story-Teller -a cursor`.

### Other agents
| Agent | Personal folder | Project folder |
|---|---|---|
| Windsurf | `~/.codeium/windsurf/skills/` | `.windsurf/skills/` |
| Cline | `~/.cline/skills/` | `.cline/skills/` |
| Roo Code | `~/.roo/skills/` | `.roo/skills/` |
| Kilo Code | `~/.kilocode/skills/` | `.kilocode/skills/` |
| Goose | `~/.config/goose/skills/` | `.goose/skills/` |
| Amp | `~/.config/agents/skills/` | `.agents/skills/` |
| OpenCode | `~/.config/opencode/skills/` | `.agents/skills/` |
| Kiro | `~/.kiro/skills/` | `.kiro/skills/` |
| Junie | `~/.junie/skills/` | `.junie/skills/` |
| Factory Droid | `~/.factory/skills/` | `.factory/skills/` |
| Antigravity | `~/.gemini/antigravity/skills/` | `.agent/skills/` |

Clone into `<folder>/3d-story-teller`, or use `install.sh --agents <name>` / `npx skills add cjavenue/3D-Story-Teller -a <agent>`. Folder conventions change; if an agent does not see the skill, check its docs or the skills CLI's agent list.

### Agents without skill support
- **Working inside the cloned repo:** agents that read `AGENTS.md` (Codex, Cursor, Copilot, Zed, Jules, Warp, Amp, OpenCode…), `CLAUDE.md` (Claude Code), `GEMINI.md` (Gemini CLI) or `.github/copilot-instructions.md` pick up the instructions automatically.
- **Aider:** `aider --read SKILL.md --read AGENTS.md`
- **Anything else:** point the agent at `SKILL.md` and `AGENTS.md`.

## Check it works
```bash
cd ~/.3d-story-teller        # or wherever you installed it
node tests/run.mjs           # 3385 passed, 0 failed
node tools/shotlist.mjs "Card 7 · P01 → P09 → P10"
```
Then ask your agent: *"Use 3d-story-teller: card 7, a 30-second film about tea country."*
