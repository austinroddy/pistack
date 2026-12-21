---
name: your-skill-name
description: What this skill does, and when to use it. Pi and ask-pistack route on this sentence.
---

# Your skill

Copy this directory to `custom-skills/<name>/`, rename this file to `SKILL.md`, and set `name` to that directory name.

Use lowercase letters, numbers, and hyphens. No leading, trailing, or doubled hyphens. At most 64 characters. Keep `description` to at most 1024 characters, and say both what the skill does and when it applies.

Write the instructions the agent should follow after it reads this file. Point at bundled files with paths relative to this directory.

Do not edit anything under `skills/`. Stock pistack stays untouched, and `/skill:ask-pistack` will see this skill the next time it scans.
