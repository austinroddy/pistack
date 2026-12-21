# pistack

Stock pstack ported to the Pi agent harness.

Upstream methodology and the stock skills are Lauren Tan's pstack ([@poteto](https://github.com/poteto)), ported from https://github.com/cursor/plugins/tree/main/pstack (commit `6e5454d3122958dd6a90e7299668a37cf2440ec3`). Details are in `ATTRIBUTION`. License: MIT.

On Pi, invoke a skill with `/skill:<name>`. Example: `/skill:poteto-mode`.

Machine, forge, and runtime patches are in [`CUSTOMIZING.md`](CUSTOMIZING.md).

## Day to day

You do not need to memorize the 60 stock skills.

1. **Setup, once.** `/skill:setup-pstack` writes `~/.pi/agent/pstack-models.md`. Every role reads that file when it picks a model.
2. **Optional prep.** `/skill:reframe` names the real problem, `/skill:sharpen` deepens the prompt, or `/skill:in-your-own-words` checks that the goal was understood.
3. **Main loop.** `/skill:poteto-mode` picks the playbook and pulls in the other skills and principles as the steps need them.
4. **Router.** `/skill:poteto-help` picks the skill, across the stock pack and any skill Pi has loaded from `~/.pi/agent/skills/` or `.pi/skills/`, and hands you a prompt. It does not start the work.

Situational skills you can invoke directly include `/skill:how`, `/skill:why`, `/skill:create-verification-skill`, `/skill:no-prose`, and `/skill:reflect`.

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

`package.json` declares the skill root:

```json
"pi": { "skills": ["./skills"] }
```

Pi discovers every directory that contains `SKILL.md` under that root.

### Symlink, without a package install

Use this or `pi install`, not both. Two copies of the same skill name collide, and Pi keeps the first.

```bash
mkdir -p ~/.pi/agent/skills
ln -s "$(pwd)/skills" ~/.pi/agent/skills/pistack
```

Pi follows the symlink and loads each nested `SKILL.md`. The same path can be listed in the `skills` array of `~/.pi/agent/settings.json` instead of being symlinked. Project skills go in `.pi/skills/` and are loaded after the project is trusted.

After you add or edit a skill in a running session, `/reload`.

## Your own skills

Pi loads any skill you place at `~/.pi/agent/skills/<name>/SKILL.md`, or at `.pi/skills/<name>/SKILL.md` when it should travel with one project. Those skills are available alongside the stock pack. Do not edit files under `skills/`.

## Sync upstream

`ATTRIBUTION` names the upstream commit this tree was ported from.

1. Fetch that repository and copy its `pstack/skills/` tree over `skills/`.
2. Re-apply only the Pi edits: model choices live in `~/.pi/agent/pstack-models.md`, project skills live in `.pi/skills/`, user skills live in `~/.pi/agent/skills/`, sessions live under `~/.pi/agent/sessions/`, and delegates are child `pi` processes (`pi --mode json -p --no-session`). Do not bring back another product's plugin manifest, subagent config, or command syntax.
3. Keep `package.json` `pi.skills` as `["./skills"]`.
