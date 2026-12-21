---
name: sample-note
description: Example custom skill shipped so the drop-in layout can be checked. Use when verifying that pistack discovers a skill under custom-skills. Replace this directory with your own skill or leave it.
disable-model-invocation: true
---

# Sample note

This skill is a fixture. It proves a directory under `custom-skills/` is discovered from its `SKILL.md` frontmatter without editing a stock pistack skill.

Delete this directory when you no longer want the example. If you do, `scripts/verify.mjs` will fail until `sample-note` is restored or the check is updated.
