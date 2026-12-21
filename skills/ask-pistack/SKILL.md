---
name: ask-pistack
description: Ask which pistack skill or flow fits your situation. Routes across stock pstack skills and any custom skills by reading each SKILL.md name and description. Use for /skill:ask-pistack.
disable-model-invocation: true
---

# Ask pistack

You don't remember every skill, so ask.

Recommend a skill, or a short ordered list, then stop. Do not start the work. Do not invoke the skill you name. The user types the next `/skill:<name>`.

Before you state what a skill does beyond its `description`, or tell the user to skip one, read that skill's `SKILL.md`. The description is for routing. The file is the source of truth.

## Discover

Find every `SKILL.md` under these roots. Skip this file.

1. The `skills/` directory that contains this skill (stock pistack).
2. `custom-skills/` next to that `skills/` directory.
3. `~/.pi/agent/skills/`
4. `~/.agents/skills/`
5. `.pi/skills/` in the working directory and each ancestor, stopping at the git root.
6. `.agents/skills/` the same way.

A directory that contains `SKILL.md` is one skill. Do not walk further into it. Ignore directories whose names start with `.` and ignore `node_modules`.

From each file's frontmatter, read `name` and `description`. If `name` is missing, use the parent directory name. Skip a file with no description. Skip `ask-pistack`.

Custom skills are peers of stock skills. A matching custom `description` outranks a stock skill that only roughly fits.

## Recommend

Match the user's situation to those descriptions.

When the stock flow fits and they have not named a skill, the usual order is:

1. `/skill:setup-pstack` once, when `~/.pi/agent/pstack-models.md` is missing and the work depends on which model runs.
2. Optional, before the task: `/skill:reframe`, `/skill:sharpen`, or `/skill:in-your-own-words`.
3. `/skill:poteto-mode` for the work. It runs the other skills its playbook needs.

Reply with:

- the situation you heard
- the `/skill:<name>` to type, or a short ordered list
- one sentence why, taken from that skill's description
- whether it is stock or custom, and the `SKILL.md` path

Then stop.
