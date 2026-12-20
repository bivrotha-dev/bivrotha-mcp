/**
 * Known issues as data (GET /api/v1/known-issues, public): the list docs/known-issues.md is
 * written from. Shared by the known_issues tool and doctor. Not a tool (the file starts with "_").
 */
import { call } from "./_lib.ts";
import type { Config } from "./_types.ts";

export interface KnownIssue {
  id: string;
  title: string;
  area: string;
  affects?: { package?: string; versions?: string; route?: string };
  workaround?: string;
  docs?: string;
}

/** Open known issues matching the filters; needs no token. */
export async function knownIssues(
  c: Config,
  filter: { area?: string | undefined; package?: string | undefined; version?: string | undefined },
): Promise<{ updatedAt?: string; issues: KnownIssue[] }> {
  const q = new URLSearchParams({ status: "open" });
  for (const [k, v] of Object.entries(filter)) if (v) q.set(k, v);
  const r = (await call(c, `${c.apiUrl}/api/v1/known-issues?${q}`, {
    headers: { accept: "application/json" },
  })) as { updatedAt?: string; issues?: KnownIssue[] } | null;
  return {
    ...(r?.updatedAt ? { updatedAt: r.updatedAt } : {}),
    issues: Array.isArray(r?.issues) ? r.issues : [],
  };
}

/**
 * For doctor: the open issues of this package at this version, and of the areas where a check
 * failed ("edge" for the edge checks, "management" for the rest), once each.
 */
export async function issuesFor(
  c: Config,
  pkg: { name: string; version: string },
  failed: string[],
): Promise<KnownIssue[]> {
  const areas = [...new Set(failed.map((n) => (n.startsWith("edge") ? "edge" : "management")))];
  const lists = await Promise.all([
    knownIssues(c, { package: pkg.name, version: pkg.version }),
    ...areas.map((area) => knownIssues(c, { area })),
  ]);
  const byId = new Map<string, KnownIssue>();
  for (const i of lists.flatMap((l) => l.issues)) byId.set(i.id, i);
  return [...byId.values()];
}
