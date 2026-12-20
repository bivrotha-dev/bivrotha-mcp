import { knownIssues } from "./_known_issues.ts";
import { obj, opt } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "known_issues",
  access: "read",
  toolset: "debug",
  op: "GET /known-issues",
  description:
    "What does not work today, and the workaround for each: the open known issues, optionally of one area or one package (with version, only those that affect it). Public data, needs no token. Read it before debugging a failure; doctor includes the ones that affect this setup.",
  inputSchema: obj({
    area: {
      type: "string",
      enum: ["edge", "management", "sdk", "cli", "mcp", "regions", "registries", "docs"],
    },
    package: { type: "string", description: "Package name in its registry, e.g. @bivrotha/node" },
    version: { type: "string", description: "A version of package (x.y.z)" },
  }),
  run: (a, c) =>
    knownIssues(c, {
      area: opt(a, "area"),
      package: opt(a, "package"),
      version: opt(a, "version"),
    }),
};
