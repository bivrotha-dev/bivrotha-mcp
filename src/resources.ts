/**
 * Docs as MCP resources (DX-76): bivrotha://docs/<slug>. The list comes from <apiUrl>/llms.txt and a
 * page from <apiUrl>/md/<slug>.md, both over HTTP, so the one-file server keeps no copy of the docs
 * and the hosted and the local server answer the same.
 */
import type { Config } from "./tools/_types.ts";

export const DOCS_URI = "bivrotha://docs/";
/** A slug is lower-case path segments; no dot, so no `..`, and no empty segment. */
const SLUG = /^[a-z0-9][a-z0-9/-]*$/;
export const validSlug = (s: string) => SLUG.test(s) && !s.includes("//") && !s.endsWith("/");

/** `- [Title](https://host/md/<slug>.md): summary` lines of llms.txt. */
const LINK = /^- \[([^\]]+)\]\([^)\s]*\/md\/([a-z0-9][a-z0-9/-]*)\.md\)/;

export interface DocResource {
  uri: string;
  name: string;
  mimeType: "text/markdown";
}

async function get(c: Config, path: string): Promise<{ status: number; text: string }> {
  const res = await (c.fetch ?? fetch)(`${c.apiUrl}${path}`);
  return { status: res.status, text: await res.text() };
}

/** One resource per docs page listed in llms.txt, in its order. */
export async function listDocResources(c: Config): Promise<DocResource[]> {
  const { status, text } = await get(c, "/llms.txt");
  if (status !== 200) throw new Error(`HTTP ${status}: ${c.apiUrl}/llms.txt`);
  const seen = new Set<string>();
  const out: DocResource[] = [];
  for (const line of text.split("\n")) {
    const m = LINK.exec(line);
    const slug = m?.[2];
    if (!m || !slug || seen.has(slug) || !validSlug(slug)) continue;
    seen.add(slug);
    out.push({ uri: `${DOCS_URI}${slug}`, name: m[1] ?? slug, mimeType: "text/markdown" });
  }
  return out;
}

/** The Markdown of one page; undefined when the uri is not a docs uri or the page does not exist. */
export async function readDocResource(
  c: Config,
  uri: string,
): Promise<{ uri: string; mimeType: "text/markdown"; text: string } | "invalid" | undefined> {
  if (!uri.startsWith(DOCS_URI)) return "invalid";
  const slug = uri.slice(DOCS_URI.length);
  if (!validSlug(slug)) return "invalid";
  const { status, text } = await get(c, `/md/${slug}.md`);
  if (status === 404) return undefined;
  if (status !== 200) throw new Error(`HTTP ${status}: ${c.apiUrl}/md/${slug}.md`);
  return { uri, mimeType: "text/markdown", text };
}
