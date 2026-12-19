import { call, obj, opt, S } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: orientation. */
export const tool: Tool = {
  name: "changelog",
  access: "read",
  toolset: "config",
  op: "GET /changelog",
  description:
    "Dated changes to the APIs, SDKs, CLI, MCP server and dashboard, newest first, each with " +
    "breaking, area and the package versions it shipped in (GET /changelog; public, needs no " +
    "token). Check it before upgrading a package: breaking: true lists only the changes that " +
    "need a change in the caller's code.",
  inputSchema: obj({
    breaking: { type: "boolean", description: "Only breaking changes" },
    since: { type: "string", format: "date", description: "Only entries on or after YYYY-MM-DD" },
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
    for (const k of ["since", "area", "package"]) {
      const v = opt(a, k);
      if (v) q.set(k, v);
    }
    // public route: no token is sent, so the tool works before any credentials are set
    return call(c, `${c.apiUrl}/api/v1/changelog${q.size ? `?${q}` : ""}`, {});
  },
};
