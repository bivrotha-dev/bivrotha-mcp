import { call, obj, opt, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "changelog",
  access: "read",
  toolset: "config",
  op: "GET /changelog",
  description:
    "Dated changes to the APIs, SDKs, CLI, MCP server and dashboard, newest first, each with " +
<<<<<<< HEAD
    "id, kind, releasedAt (when it went live; null = merged but not released), effective, breaking, " +
=======
    "id, kind, releasedAt (when it went live; null = merged, not released), effective, breaking, " +
>>>>>>> cx/fix8/ts-tests-b
    "area and the package versions it shipped in (GET /changelog; public, needs no token). " +
    "Check it before upgrading a package: breaking: true lists only the changes that need a " +
    'change in the caller\'s code; kind: "gating,pricing,limits" lists the announced changes ' +
    "to plans, prices and limits.",
  inputSchema: obj({
    breaking: { type: "boolean", description: "Only breaking changes" },
    since: {
      type: "string",
      description: "Only entries released on or after this day (YYYY-MM-DD) or ISO time",
    },
    kind: {
      type: "string",
      description:
        "Only these kinds, comma separated: added, changed, fixed, deprecated, breaking, gating, pricing, limits",
    },
    released: {
      type: "boolean",
      description: "true: only live entries; false: only entries merged but not released",
    },
    area: {
      type: "string",
      enum: ["api", "edge", "sdk", "cli", "mcp", "dashboard", "docs"],
      description: "Only entries of one area",
    },
    package: { ...S.str, description: "Only entries that name this package, e.g. @bivrotha/sdk" },
  }),
  run: (a, c) => {
    const q = new URLSearchParams();
    if (a.breaking === true) q.set("breaking", "true");
    if (typeof a.released === "boolean") q.set("released", String(a.released));
    for (const k of ["since", "kind", "area", "package"]) {
      const v = opt(a, k);
      if (v) q.set(k, v);
    }
    // public route: no token is sent, so the tool works before any credentials are set
    return call(c, `${c.apiUrl}/api/v1/changelog${q.size ? `?${q}` : ""}`, {});
  },
};
