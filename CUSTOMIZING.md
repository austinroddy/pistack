# Customizing pistack

The stock pack assumes GitHub CLI or Origin CLI, Bun for the PR watcher, `mise` for formal-verification toolchains, Tailscale for local UI exposure, and a `pi` binary on `PATH`. Patch the files below when this machine, forge, or runtime stack differs. Put custom skills in Pi's own skill directories.

After a patch, run `/reload` in a live Pi session so the edited skill text is loaded.

## Git forge and PR/CI CLIs

These files speak `gh` by default and `origin pr` when Origin's CLI resolves the repository:

- `skills/poteto-mode/playbooks/babysit.md`
- `skills/poteto-mode/playbooks/shipping.md`
- `skills/poteto-mode/playbooks/opening-a-pr.md`
- `skills/poteto-mode/playbooks/autopilot-full.md`
- `skills/poteto-mode/playbooks/autopilot-stack.md` (inherits forge resolution from Autopilot-full)
- `skills/poteto-mode/references/bugbot-triage.md` (review-thread handling that Babysit drives through the forge CLI)
- `skills/poteto-mode/scripts/worktree-audit.sh` (PR list via `origin pr list` or `gh pr list`)

Replace every forge command with the CLI that this repository actually uses. Keep the playbook steps, and update the command names, flags, and JSON field names to match that CLI.

GitLab (`glab`) mapping:

| Stock command | GitLab replacement |
| --- | --- |
| `gh pr create` | `glab mr create` |
| `gh pr view` | `glab mr view` |
| `gh pr checks` | `glab ci status` or `glab mr view` with pipeline fields |
| `gh pr merge` | `glab mr merge` |
| `gh pr edit --base` | `glab mr update --target-branch` |
| `gh api .../pulls/<pr>/comments/<id>/replies` | `glab api` against the matching merge-request discussion endpoint |
| `gh pr list --json number,state,headRefName` | `glab mr list` with JSON output, then map `iid`, `state`, and `source_branch` |

Bitbucket or an internal forge: swap in that forge's CLI (or HTTP calls wrapped as a small script) for create, view, checks, merge, retarget, comment reply, and list. In `skills/poteto-mode/scripts/worktree-audit.sh`, keep the `jq` reshape that produces `{number, state, head}` so the rest of the script stays unchanged.

If the git remote is named something other than `origin`, also update the `git fetch origin` line and the `origin/HEAD`, `origin/main`, and `origin/master` candidates in `skills/poteto-mode/scripts/worktree-audit.sh`.

## PR watch daemon and the Bun dependency

GitHub babysit and shipping poll through:

- `skills/poteto-mode/scripts/watch-pr/watch-pr` (Bun shebang)
- `skills/poteto-mode/scripts/bootstrap.ts` (runs `bun install --frozen-lockfile` when `commander` is missing)
- `skills/poteto-mode/scripts/package.json` and `skills/poteto-mode/scripts/bun.lock`
- `skills/poteto-mode/scripts/watch-pr/github.ts` (shells out to `gh`)

Babysit and Shipping cite `scripts/watch-pr/watch-pr` relative to `skills/poteto-mode/`, which is `skills/poteto-mode/scripts/watch-pr/watch-pr`.

On a machine that already has Bun, the first watcher run installs `commander` from the lockfile and restarts. Keep that path when Bun and network installs are allowed.

On a Node-only or locked-down machine, pick one of these replacements and point Babysit and Shipping at it:

1. **One-shot forge CLI checks.** Drop the daemon. In `skills/poteto-mode/playbooks/babysit.md` and `skills/poteto-mode/playbooks/shipping.md`, replace `skills/poteto-mode/scripts/watch-pr/watch-pr` and `--status-only` / `--queued-stack` with the forge's own status commands, for example `gh pr checks <pr>`, `glab ci status`, or the internal CLI's equivalent. Re-run the command until checks settle.
2. **Zero-dependency Node poller.** Write a small Node script that loops the same one-shot CLI, sleeps, and prints a terminal verdict (`PASS`, `FAIL`, or still pending). Use only Node built-ins (`node:child_process`, `node:timers/promises`). Keep the CLI flags the playbooks already pass (`--status-only`, `--queued-stack`, `--stack-prs`) or rewrite those playbook lines to the new flags.

If Bun is present but auto-install is forbidden, run `bun install --frozen-lockfile` once in `skills/poteto-mode/scripts/` on a machine that can reach the registry, vendor `node_modules/commander`, and edit `skills/poteto-mode/scripts/bootstrap.ts` so it skips `Bun.spawnSync(... install ...)`.

The watcher talks to GitHub through `gh`. A GitLab, Bitbucket, or internal forge needs the reader in `skills/poteto-mode/scripts/watch-pr/github.ts` rewritten, or the one-shot CLI path above.

## Formal verification and auto-installed toolchains

TLA+ and Lean 4 charts live in:

- `skills/statechart/SKILL.md`
- `skills/statechart/scripts/` (launcher `skills/statechart/scripts/statechart`, TLC lookup in `skills/statechart/scripts/run.ts`, Lean lookup in `skills/statechart/scripts/lean/run.ts`)

Related skills that send agents at `/statechart`:

- `skills/create-formal-verification-skill/SKILL.md`
- `skills/maintain-formal-verification-skill/SKILL.md`

Stock behavior on first use:

- TLA+: if `TLA2TOOLS` is unset, `skills/statechart/scripts/run.ts` asks `mise` to install `java@temurin-25` and TLC (`tla2tools` 1.7.4). Java 11 or later is enough when you supply the jar yourself.
- Lean 4: lookup order is `LEAN_SYSROOT`, then `lean` and `lake` on `PATH`, then a `mise` `http:lean` install pinned to `v4.34.1`. Any other Lean version exits 2.

Point the skill at pre-installed binaries:

```bash
export TLA2TOOLS=/opt/tla/tla2tools.jar
export JAVA=/usr/bin/java
export LEAN_SYSROOT=/opt/lean-4.34.1
# LEAN_SYSROOT must contain bin/lean and bin/lake, both reporting v4.34.1
```

You can also put `lean` and `lake` from a `v4.34.1` toolchain on `PATH` and leave `LEAN_SYSROOT` unset.

To stop `mise` installs, set `TLA2TOOLS` (and `JAVA` if `java` is not already on `PATH`) and set `LEAN_SYSROOT` or a matching `PATH` before the first `/skill:statechart` run. Edit `skills/statechart/scripts/run.ts` and `skills/statechart/scripts/lean/run.ts` if the process environment cannot carry those variables.

If this machine will never run TLA+ or Lean charts, delete `skills/statechart/` and remove the `/statechart` hand-off from `skills/create-formal-verification-skill/SKILL.md`. Keep `skills/create-formal-verification-skill/SKILL.md` and `skills/maintain-formal-verification-skill/SKILL.md` when the project still generates or maintains a verifier that is not statechart.

`skills/statechart/scripts/statechart` needs Node 22.18 to 22.x, Node 23.6 or later, Bun 1.1.5 or later, or Deno 2.0 or later. On native Windows, run `node --disable-warning=ExperimentalWarning skills/statechart/scripts/statechart.ts`.

## Tunneling and local UI exposure

`skills/make-bot-ui/SKILL.md` binds the local server to `0.0.0.0:<port>` and publishes it with Tailscale:

- If `tailscale status` already shows an online node, the skill skips install and reads the hostname and IPv4 address from the existing CLI.
- If Tailscale is missing, the skill runs `curl -fsSL https://tailscale.com/install.sh | sudo sh`, then `sudo tailscale up`.

On a machine that already has `tailscale` on `PATH`, delete the install block and keep the `tailscale status` / `tailscale ip -4` / `tailscale up` steps.

To use another tunnel, replace the Tailscale section with that tool's commands and still give the user a reachable URL. Examples: `cloudflared tunnel`, `ngrok http <port>`, or an SSH reverse tunnel. Keep the server bound to `0.0.0.0` when peers must connect from another host. Keep the webhook sender key on the server.

## Model routing and Pi delegation

`skills/setup-pstack/SKILL.md` writes `~/.pi/agent/pstack-models.md`. Every role reads that file when it picks a model. Edit the skill when this Pi install uses different model ids, a different models file, or a different output path. Detected slugs must be ids that `pi --model` accepts (`/model` picker or `~/.pi/agent/models.json`).

Child processes are specified in `skills/poteto-mode/SKILL.md`:

```bash
pi --mode json -p --no-session
```

Read-only delegates add `--tools read,grep,find,ls`. Pass `--model <slug>` unless the role is `inherit-parent` or `auto`.

`skills/poteto-mode/worker.md` is the file every delegate reads first. If `pi` is not on `PATH`, or the binary has another name, change the spawn line in `skills/poteto-mode/SKILL.md` to the absolute binary path and keep the same flags. Update the same flags in `README.md` under Sync upstream so a later stock copy does not restore a missing binary name.

## Shell and CLI assumptions

`skills/poteto-mode/scripts/worktree-audit.sh` needs:

- `bash`
- `git` (worktrees, merge-base, fetch)
- `origin` or `gh` for PR state
- `jq` to reshape PR JSON
- `rg` to find the latest Pi session transcript under `~/.pi/agent/sessions/`
- `awk`, `sed`, `stat`, `date`, `du`, `sort`, `mktemp`

Install those tools, or edit the script to the equivalents this machine has (`python3 -c` in place of `jq`, `grep -R` in place of `rg`). Keep the script read-only.

`skills/show-me-your-work/scripts/log.sh` needs POSIX/bash utilities: `bash`, `dirname`, `mkdir`, `date -u`, `tr`, and `printf`. When the login shell is not bash, keep the bash shebang, or rewrite the script in POSIX `sh` after confirming `set -euo pipefail` and `local` are unused.

## Adding custom skills

User-written skills load from Pi's skill directories:

- `~/.pi/agent/skills/<name>/SKILL.md` for skills that follow the user
- `.pi/skills/<name>/SKILL.md` for skills that travel with one project, after the project is trusted

Each skill needs Pi frontmatter with `name` and `description`. Invoke with `/skill:<name>`. After adding or editing a skill in a running session, `/reload`.

Keep the stock files under `skills/` as the pack this repository ships. Machine, forge, and runtime patches belong in the paths listed above. New workflow skills belong in the Pi skill directories.
