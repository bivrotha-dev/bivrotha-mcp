#!/usr/bin/env node
// The table of every MCP tool in docs/ai-agents (PF-118): one row per tool with its access, toolset
// and the first sentence of its description, written from the tool files so the page and the
// server cannot drift apart.
//
//   node scripts/tools-table.mjs            print the table
//   node scripts/tools-table.mjs --write    rewrite the facts block in docs/_parts/ai-agents/pf-p50-tools-table.md
//   node scripts/tools-table.mjs --check    exit 1 when that block is stale
//
// The block is also a docs-facts block (`facts:mcp-tools`, tools/docs-facts/mcp-tools.mjs), so
// `node tools/docs-facts.mjs` rewrites it and its --check runs in CI. src/tools-table.test.ts renders
// the same table from the real TOOLS (descriptions evaluated by TypeScript) and fails when this
// parser and the server disagree or when the page is stale. Adding a tool file changes the table.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const PART = "docs/_parts/ai-agents/pf-p50-tools-table.md";
const MAX = 220;

/** The first sentence of a description, one line, at most MAX characters. */
export function firstSentence(description) {
  const t = String(description).replace(/\s+/g, " ").trim();
  // "e.g." and "i.e." do not end a sentence
  const masked = t.replace(/\b(e\.g|i\.e|vs|etc)\./gi, (m) => m.replace(/\./g, "\uE000"));
  const m = /^(.*?[.!?])(?=\s|$)/.exec(masked);
  let s = (m ? m[1] : masked).replace(/\uE000/g, ".");
  if (s.length > MAX) s = `${s.slice(0, s.lastIndexOf(" ", MAX - 3))}...`;
  return s;
}

const cell = (s) =>
  String(s ?? "")
    .replace(/\s*\n\s*/g, " ")
    .replace(/\|/g, "\\|")
    .trim();

/** The access cell: `read`, `write`, `sensitive`, with the two things a caller must know. */
export function accessCell(t) {
  const notes = [];
  if (t.sensitiveWhen && t.access !== "sensitive") notes.push("confirmation for some calls");
  if (t.edge) notes.push("edge key");
  return notes.length ? `${t.access} (${notes.join(", ")})` : t.access;
}

/** The Markdown table of tools `[{name, access, toolset, edge, sensitiveWhen, description}]`, sorted by name. */
export function renderTable(tools) {
  const rows = [...tools]
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map((t) => [
      `\`${t.name}\``,
      accessCell(t),
      `\`${t.toolset ?? "core"}\``,
      firstSentence(t.description),
    ]);
  const head = ["Tool", "Access", "Toolset", "What it does"];
  return [head, head.map(() => "---"), ...rows]
    .map((r) => `| ${r.map(cell).join(" | ")} |`)
    .join("\n");
}

/**
 * The value of the `description:` of the tool in a source file: the string literals joined by `+`,
 * up to the first template expression or anything else that is not a literal.
 */
export function descriptionOf(src) {
  const from = src.search(/^export const tool\b/m);
  const m = /^ {2}description:\s*/m.exec(src.slice(from));
  if (!m) throw new Error("no description");
  let i = from + m.index + m[0].length;
  let out = "";
  for (;;) {
    while (/\s/.test(src[i])) i++;
    const q = src[i];
    if (q !== '"' && q !== "'" && q !== "`") return out;
    let j = i + 1;
    let stop = false;
    for (; j < src.length; j++) {
      if (src[j] === "\\") j++;
      else if (src[j] === q) break;
      else if (q === "`" && src[j] === "$" && src[j + 1] === "{") {
        stop = true;
        break;
      }
    }
    if (stop) return out + src.slice(i + 1, j); // the text before the expression is the sentence's start
    try {
      out += Function(`"use strict"; return ${src.slice(i, j + 1)};`)();
    } catch {
      // a literal that is not valid JavaScript: the sentence is what stands before it
      return out || src.slice(i + 1, j);
    }
    i = j + 1;
    while (/\s/.test(src[i])) i++;
    if (src[i] === "+") {
      i++;
      continue;
    }
    return out;
  }
}

/**
 * The description of an alias tool, which opens with `${other.description}`: the one of the tool file
 * it imports `other` from (an alias of an alias is followed).
 */
export function inheritedDescription(src, read) {
  const name = /^ {2}description:\s*`\$\{(\w+)\.description\}/m.exec(src)?.[1];
  const imported = new RegExp(`\\{[^}]*\\bas ${name}\\b[^}]*\\} from "\\./([^"]+)"`);
  const file = name && imported.exec(src)?.[1];
  if (!file) return "";
  const s = read(file.replace(/\.js$/, ".ts"));
  return descriptionOf(s) || inheritedDescription(s, read);
}

/** The tools of a folder of tool files, as the table reads them. */
export function toolsFromSources(list, read) {
  return list
    .filter((f) => f.endsWith(".ts") && !f.startsWith("_") && !/\.(test|generated)\./.test(f))
    .map((f) => read(f))
    .filter((s) => /^export const tool\b/m.test(s))
    .map((s) => ({
      name: /^ {2}name: "([^"]+)",$/m.exec(s)?.[1],
      access: /^ {2}access: "([^"]+)",$/m.exec(s)?.[1],
      toolset: /^ {2}toolset: "([^"]+)",$/m.exec(s)?.[1],
      edge: /^ {2}edge: true,$/m.test(s),
      sensitiveWhen: /^ {2}sensitiveWhen:/m.test(s),
      description: descriptionOf(s) || inheritedDescription(s, read),
    }));
}

/** The table for the tool files of `dir` (default: src/tools of this package). */
export function tableFromDir(dir = fileURLToPath(new URL("../src/tools", import.meta.url))) {
  return renderTable(
    toolsFromSources(readdirSync(dir).sort(), (f) => readFileSync(`${dir}/${f}`, "utf8")),
  );
}

const root = fileURLToPath(new URL("../../..", import.meta.url));
const START = "<!-- facts:mcp-tools:start -->";
const END = "<!-- facts:mcp-tools:end -->";

/** `md` with the facts block replaced by `table`. */
export function splice(md, table) {
  const a = md.indexOf(START);
  const b = md.indexOf(END);
  if (a < 0 || b < a) throw new Error(`${PART}: the ${START} ... ${END} markers are missing`);
  return `${md.slice(0, a + START.length)}\n${table}\n${md.slice(b)}`;
}

function main() {
  const table = tableFromDir();
  if (!process.argv.includes("--write") && !process.argv.includes("--check"))
    return console.log(table);
  const file = `${root}${PART}`;
  const cur = readFileSync(file, "utf8");
  const next = splice(cur, table);
  if (process.argv.includes("--check")) {
    if (cur !== next) {
      console.error(
        `tools-table: ${PART} is stale: run node sdk/mcp/scripts/tools-table.mjs --write`,
      );
      process.exit(1);
    }
    return;
  }
  if (cur !== next) writeFileSync(file, next);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main();
