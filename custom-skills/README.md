# Custom skills

Drop a skill here and pistack will treat it as a peer of the stock skills. You do not edit anything under `skills/`.

```text
custom-skills/<name>/
├── SKILL.md
├── references/
├── scripts/
└── assets/
```

`SKILL.md` starts with frontmatter:

```markdown
---
name: <name>
description: What it does, and when to use it.
---
```

`name` matches the directory: lowercase letters, numbers, and hyphens, no leading, trailing, or doubled hyphens, at most 64 characters. `description` is required and at most 1024 characters. Pi routes on that sentence, and so does `/skill:ask-pistack`.

`template/TEMPLATE.md` is a starter. It is not named `SKILL.md`, so Pi does not load it. `sample-note/` is a real skill with `disable-model-invocation: true`, so it is available as `/skill:sample-note` and is not auto-selected. It exists so `scripts/verify.mjs` can prove this layout is discovered.

The same shape works in `~/.pi/agent/skills/<name>/`, `~/.agents/skills/<name>/`, and a project's `.pi/skills/<name>/` or `.agents/skills/<name>/`. Those locations are scanned too. A package install of pistack already includes this `custom-skills/` directory via the `pi.skills` manifest.
