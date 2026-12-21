#!/usr/bin/env node
/**
 * Deterministic checks for the pistack Pi port.
 * Pi skill rules follow packages/coding-agent docs/skills.md and
 * packages/coding-agent/src/core/skills.ts (name, description, discovery).
 */

import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const MAX_NAME = 64;
const MAX_DESCRIPTION = 1024;

const PRINCIPLES = [
  "principle-attack-the-premise",
  "principle-boundary-discipline",
  "principle-build-the-lever",
  "principle-encode-lessons-in-structure",
  "principle-exhaust-the-design-space",
  "principle-experience-first",
  "principle-explain-the-number",
  "principle-fix-root-causes",
  "principle-foundational-thinking",
  "principle-guard-the-context-window",
  "principle-laziness-protocol",
  "principle-make-operations-idempotent",
  "principle-migrate-callers-then-delete-legacy-apis",
  "principle-minimize-reader-load",
  "principle-model-the-domain",
  "principle-never-block-on-the-human",
  "principle-outcome-oriented-execution",
  "principle-prove-it-works",
  "principle-redesign-from-first-principles",
  "principle-separate-before-serializing-shared-state",
  "principle-sequence-verifiable-units",
  "principle-subtract-before-you-add",
  "principle-test-behavior-not-implementation",
  "principle-type-system-discipline",
];

const WORKFLOWS = [
  "architect",
  "arena",
  "automate-me",
  "benchmark-checklist",
  "blast-radius",
  "bro",
  "correct",
  "create-formal-verification-skill",
  "create-verification-skill",
  "figure-it-out",
  "how",
  "in-your-own-words",
  "interrogate",
  "ketchup",
  "ketchup-video",
  "maintain-formal-verification-skill",
  "maintain-verification-skill",
  "make-bot-ui",
  "no-comments",
  "no-prose",
  "poteto-help",
  "poteto-mode",
  "recall",
  "reflect",
  "reframe",
  "setup-pstack",
  "sharpen",
  "show-me-your-work",
  "statechart",
  "swarm",
  "tdd",
  "teach",
  "technical-writing",
  "typescript-best-practices",
  "unslop",
  "why",
];

const STOCK = [...PRINCIPLES, ...WORKFLOWS];
const errors = [];

function fail(message) {
  errors.push(message);
}

function parseFrontmatter(raw) {
  const text = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  if (!text.startsWith("---\n")) {
    throw new Error("SKILL.md must start with --- frontmatter");
  }
  const end = text.indexOf("\n---\n", 3);
  if (end < 0) throw new Error("unterminated frontmatter");
  return { data: parseYaml(text.slice(4, end)), body: text.slice(end + 5) };
}

function parseYaml(yaml) {
  const lines = yaml.split("\n");
  const data = {};
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line.trim() || line.trimStart().startsWith("#")) continue;
    const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
    if (!match) throw new Error(`cannot parse frontmatter line: ${line}`);
    const key = match[1];
    let rest = match[2];
    if (rest === ">" || rest === ">-" || rest === "|" || rest === "|-") {
      const fold = rest.startsWith(">");
      const block = [];
      while (i + 1 < lines.length) {
        const next = lines[i + 1];
        if (next !== "" && !/^\s/.test(next)) break;
        block.push(next);
        i++;
      }
      const indents = block.filter((entry) => entry.trim()).map((entry) => /^\s*/.exec(entry)[0].length);
      const min = indents.length ? Math.min(...indents) : 0;
      const stripped = block.map((entry) => (entry === "" ? "" : entry.slice(min)));
      if (fold) {
        let out = "";
        let paragraph = [];
        const flush = () => {
          if (!paragraph.length) return;
          const piece = paragraph.join(" ").replace(/[ \t]+/g, " ").trim();
          out += (out ? "\n" : "") + piece;
          paragraph = [];
        };
        for (const entry of stripped) {
          if (!entry.trim()) flush();
          else paragraph.push(entry.trim());
        }
        flush();
        rest = out;
      } else {
        rest = stripped.join("\n").replace(/\n$/, "");
      }
    } else if (rest.startsWith('"') || rest.startsWith("'")) {
      rest = unquote(rest);
    } else if (rest === "true") {
      rest = true;
    } else if (rest === "false") {
      rest = false;
    }
    data[key] = rest;
  }
  return data;
}

function unquote(raw) {
  const quote = raw[0];
  if (raw.at(-1) !== quote) throw new Error(`unterminated quote: ${raw}`);
  const body = raw.slice(1, -1);
  if (quote === "'") return body.replace(/''/g, "'");
  let out = "";
  for (let i = 0; i < body.length; i++) {
    if (body[i] === "\\" && i + 1 < body.length) {
      const next = body[++i];
      if (next === "n") out += "\n";
      else if (next === "t") out += "\t";
      else out += next;
    } else {
      out += body[i];
    }
  }
  return out;
}

function nameErrors(name) {
  const found = [];
  if (typeof name !== "string" || name === "") found.push("name is required");
  else {
    if (name.length > MAX_NAME) found.push(`name exceeds ${MAX_NAME} characters (${name.length})`);
    if (!/^[a-z0-9-]+$/.test(name)) {
      found.push("name contains invalid characters (must be lowercase a-z, 0-9, hyphens only)");
    }
    if (name.startsWith("-") || name.endsWith("-")) found.push("name must not start or end with a hyphen");
    if (name.includes("--")) found.push("name must not contain consecutive hyphens");
  }
  return found;
}

function descriptionErrors(description) {
  if (typeof description !== "string" || description.trim() === "") return ["description is required"];
  if (description.length > MAX_DESCRIPTION) {
    return [`description exceeds ${MAX_DESCRIPTION} characters (${description.length})`];
  }
  return [];
}

function loadSkillFile(filePath) {
  const raw = readFileSync(filePath, "utf8");
  const { data, body } = parseFrontmatter(raw);
  const parent = dirname(filePath).split(sep).at(-1);
  const name = typeof data.name === "string" && data.name !== "" ? data.name : parent;
  return { filePath, parent, name, description: data.description, disable: data["disable-model-invocation"], body, data };
}

/**
 * Pi discovery: a directory containing SKILL.md is one skill and is not
 * walked further. Other directories are walked. Dot directories and
 * node_modules are skipped. Root-level .md files are not treated as skills
 * here; pistack ships directory skills only.
 */
function discoverSkills(dir) {
  const found = [];
  if (!existsSync(dir)) return found;
  const entries = readdirSync(dir, { withFileTypes: true });
  const skill = entries.find((entry) => entry.name === "SKILL.md" && (entry.isFile() || entry.isSymbolicLink()));
  if (skill) {
    const filePath = join(dir, "SKILL.md");
    if (statSync(filePath).isFile()) found.push(loadSkillFile(filePath));
    return found;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".") || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    let isDirectory = entry.isDirectory();
    if (entry.isSymbolicLink()) {
      try {
        isDirectory = statSync(full).isDirectory();
      } catch {
        continue;
      }
    }
    if (isDirectory) found.push(...discoverSkills(full));
  }
  return found;
}

function checkSkill(skill, { requireDirectoryMatch }) {
  const where = relative(ROOT, skill.filePath);
  for (const message of nameErrors(skill.name)) fail(`${where}: ${message}`);
  for (const message of descriptionErrors(skill.description)) fail(`${where}: ${message}`);
  if (requireDirectoryMatch && skill.name !== skill.parent) {
    fail(`${where}: name ${JSON.stringify(skill.name)} does not match directory ${skill.parent}`);
  }
  if (skill.disable !== undefined && skill.disable !== true && skill.disable !== false) {
    fail(`${where}: disable-model-invocation must be a boolean`);
  }
}

function walkFiles(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git" || entry.name === "node_modules") continue;
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkFiles(full, out);
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

function isBinary(buf) {
  return buf.includes(0);
}

const HARNESS = [
  { name: ".cursor", re: /\.cursor/ },
  { name: ".mdc", re: /\.mdc/ },
  { name: ".claude", re: /\.claude/ },
  { name: "CLAUDE.md", re: /CLAUDE\.md/ },
  { name: "Claude Code", re: /Claude Code/ },
  { name: "Cursor", re: /\bCursor\b/ },
];

const PERSONAL = [
  { name: "rstack", re: /\brstack\b/i },
  { name: "austin", re: /\baustin\b/i },
  { name: "roddy", re: /\broddy\b/i },
  { name: "austinroddy", re: /austinroddy/i },
];

function scanHarness(filePath, text) {
  const rel = relative(ROOT, filePath);
  for (const rule of HARNESS) {
    if (rule.re.test(text)) fail(`${rel}: harness reference ${rule.name}`);
  }
  if (rel !== "README.md" && rel !== "LICENSE" && rel !== "ATTRIBUTION" && text.includes("cursor/plugins")) {
    fail(`${rel}: cursor/plugins is only allowed in LICENSE, ATTRIBUTION, and the README credit line`);
  }
}

function main() {
  if (PRINCIPLES.length !== 24) fail(`expected 24 principle skills, listed ${PRINCIPLES.length}`);
  if (WORKFLOWS.length !== 36) fail(`expected 36 workflow skills, listed ${WORKFLOWS.length}`);
  if (STOCK.length !== 60) fail(`expected 60 stock skills, listed ${STOCK.length}`);

  const stockDir = join(ROOT, "skills");
  const discovered = discoverSkills(stockDir);
  const byName = new Map();
  for (const skill of discovered) {
    checkSkill(skill, { requireDirectoryMatch: true });
    if (byName.has(skill.name)) fail(`duplicate skill name ${skill.name}`);
    byName.set(skill.name, skill);
  }

  for (const name of STOCK) {
    if (!byName.has(name)) fail(`missing stock skill ${name}`);
  }
  if (!byName.has("ask-pistack")) fail("missing ask-pistack");
  if (discovered.length !== 61) {
    fail(`expected 61 skills under skills/ (60 stock + ask-pistack), found ${discovered.length}`);
  }
  const extra = [...byName.keys()].filter((name) => name !== "ask-pistack" && !STOCK.includes(name));
  for (const name of extra) fail(`unexpected skill under skills/: ${name}`);

  const poteto = byName.get("poteto-mode");
  if (poteto && (!poteto.body.includes("custom-skills") || !poteto.body.includes("ask-pistack"))) {
    fail("poteto-mode must treat custom skills and ask-pistack as first-class");
  }
  const router = byName.get("ask-pistack");
  if (router) {
    if (router.disable !== true) fail("ask-pistack must set disable-model-invocation: true");
    if (!router.body.includes("custom-skills") || !router.body.includes("description")) {
      fail("ask-pistack must discover skills from SKILL.md description frontmatter, including custom-skills");
    }
  }

  const customRoot = join(ROOT, "custom-skills");
  const custom = discoverSkills(customRoot);
  for (const skill of custom) checkSkill(skill, { requireDirectoryMatch: true });
  const sample = custom.find((skill) => skill.name === "sample-note");
  if (!sample) fail("custom-skills layout did not discover sample-note");
  else if (sample.parent !== "sample-note") fail("sample-note was not discovered from custom-skills/sample-note/");
  if (custom.some((skill) => skill.filePath.endsWith(`${sep}TEMPLATE.md`) || skill.filePath.endsWith("/TEMPLATE.md"))) {
    fail("template file was discovered as a skill; keep it off the SKILL.md name");
  }
  const template = join(customRoot, "template", "TEMPLATE.md");
  if (!existsSync(template)) fail("missing custom-skills/template/TEMPLATE.md");

  const pkgPath = join(ROOT, "package.json");
  let pkg;
  try {
    pkg = JSON.parse(readFileSync(pkgPath, "utf8"));
  } catch (error) {
    fail(`package.json: ${error.message}`);
  }
  const declared = pkg?.pi?.skills;
  if (!Array.isArray(declared) || declared.length !== 2 || declared[0] !== "./skills" || declared[1] !== "./custom-skills") {
    fail('package.json pi.skills must be ["./skills", "./custom-skills"]');
  }
  if (!pkg?.keywords?.includes("pi-package")) fail('package.json keywords must include "pi-package"');

  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  const creditHits = readme.split("cursor/plugins").length - 1;
  if (creditHits !== 1) fail(`README.md must contain cursor/plugins exactly once (the upstream credit); found ${creditHits}`);

  const harnessFiles = [
    ...walkFiles(join(ROOT, "skills")),
    ...walkFiles(join(ROOT, "custom-skills")),
    join(ROOT, "README.md"),
    join(ROOT, "package.json"),
  ];
  for (const filePath of harnessFiles) {
    const buf = readFileSync(filePath);
    if (isBinary(buf)) continue;
    scanHarness(filePath, buf.toString("utf8"));
  }

  for (const filePath of walkFiles(ROOT)) {
    if (filePath.endsWith(`${sep}scripts${sep}verify.mjs`)) continue;
    const buf = readFileSync(filePath);
    if (isBinary(buf)) continue;
    const text = buf.toString("utf8");
    const rel = relative(ROOT, filePath);
    for (const rule of PERSONAL) {
      if (rule.re.test(text)) fail(`${rel}: personal reference ${rule.name}`);
    }
  }

  if (errors.length) {
    console.error(`pistack verify: ${errors.length} failure(s)`);
    for (const message of errors) console.error(`  ${message}`);
    process.exit(1);
  }

  console.log("pistack verify: ok");
  console.log(`  stock skills: ${STOCK.length} (${PRINCIPLES.length} principle + ${WORKFLOWS.length} workflow)`);
  console.log(`  ask-pistack: present`);
  console.log(`  skills discovered under skills/: ${discovered.length}`);
  console.log(`  custom skills discovered: ${custom.map((skill) => skill.name).join(", ")}`);
  console.log(`  sample-note path: ${relative(ROOT, sample.filePath)}`);
  console.log("  harness scan: skills/, custom-skills/, README.md, package.json");
  console.log("  personal-reference scan: repository text files");
}

main();
