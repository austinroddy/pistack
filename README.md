# pistack

pstack for the [Pi](https://github.com/earendil-works/pi) agent harness, plus a place to drop your own skills without editing the stock pack.

Upstream methodology and the stock skills are Lauren Tan's pstack ([@poteto](https://github.com/poteto)), ported from https://github.com/cursor/plugins/tree/main/pstack (commit `6e5454d3122958dd6a90e7299668a37cf2440ec3`). `ask-pistack` follows Matt Pocock's ask-matt pattern (ask which skill fits, then stop) and does not include his other skills. Details are in `ATTRIBUTION`. License: MIT.

On Pi, invoke a skill with `/skill:<name>`. Example: `/skill:poteto-mode`.

## Day to day

You do not need to memorize the 60 stock skills.

1. **Setup, once.** `/skill:setup-pstack` writes `~/.pi/agent/pstack-models.md`. Every role reads that file when it picks a model. Claude and other model ids are normal here. The file records which id each role uses.
2. **Optional, before the task.** `/skill:reframe` (name the problem), `/skill:sharpen` (deepen the prompt), or `/skill:in-your-own-words` (check you understood the goal).
3. **Do the work.** `/skill:poteto-mode` picks a playbook and runs the other skills as the steps need them. If you are not sure which skill fits, including one you added yourself, `/skill:ask-pistack` reads each `SKILL.md` `name` and `description` and tells you what to type. It does not start the work.

`/skill:poteto-help` answers questions about the pack and hands you a prompt. It does not start a run.

## Install

From a checkout of this repository:

```bash
pi install .
```

That records the package in `~/.pi/agent/settings.json`. `pi list` shows it. `pi install . --local` writes `.pi/settings.json` for one project instead, after the project is trusted.

From git, use this repository's clone URL:

```bash
pi install git:github.com/example/pistack
```

Pin a ref with `@<tag-or-commit>` when you want the checkout to stay put. `pi update --extensions` reconciles an unpinned git install.

`package.json` declares both skill roots:

```json
"pi": { "skills": ["./skills", "./custom-skills"] }
```

Pi discovers every directory that contains `SKILL.md` under those roots.

### Symlink, without a package install

Use this or `pi install`, not both. Two copies of the same skill name collide, and Pi keeps the first.

```bash
mkdir -p ~/.pi/agent/skills
ln -s "$(pwd)/skills" ~/.pi/agent/skills/pistack
ln -s "$(pwd)/custom-skills" ~/.pi/agent/skills/pistack-custom
```

Pi follows the symlinks and loads each nested `SKILL.md`. The same two paths can be listed in the `skills` array of `~/.pi/agent/settings.json` instead of being symlinked. Project copies go in `.pi/skills/` and are loaded after the project is trusted.

After you add or edit a skill in a running session, `/reload`.

## Custom skills

Put a new skill in `custom-skills/<name>/SKILL.md`, or in `~/.pi/agent/skills/<name>/SKILL.md`. Do not edit files under `skills/`.

`custom-skills/template/TEMPLATE.md` is the starter. `custom-skills/README.md` has the frontmatter rules. `custom-skills/sample-note/` is a real fixture so discovery can be checked. It does not auto-invoke.

`/skill:poteto-mode` treats skills found in those directories as peers of the stock skills. `/skill:ask-pistack` routes across both, from the frontmatter it reads at the moment you ask.

## Sync upstream

`ATTRIBUTION` names the upstream commit this tree was ported from.

1. Fetch that repository and copy its `pstack/skills/` tree over `skills/`. Leave `skills/ask-pistack/` in place.
2. Re-apply only the Pi edits: model choices live in `~/.pi/agent/pstack-models.md`, project skills live in `.pi/skills/`, user skills live in `~/.pi/agent/skills/`, sessions live under `~/.pi/agent/sessions/`, and delegates are child `pi` processes (`pi --mode json -p --no-session`). Do not bring back another product's plugin manifest, subagent config, or command syntax.
3. Keep `custom-skills/`, `ask-pistack`, and the `pi.skills` manifest. Personal skills stay outside `skills/`.
4. Run `node scripts/verify.mjs`.

## Check

```bash
node scripts/verify.mjs
```

The script checks Pi frontmatter and skill names, requires the 60 stock skills plus `ask-pistack`, requires `sample-note` under `custom-skills/`, and rejects harness leftovers.
