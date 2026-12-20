import { deprecations } from "./_deprecations.ts";
import { obj, orgOf, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_deprecations",
  access: "read",
  toolset: "config",
  op: "GET /deprecations",
  description:
    "The deprecated routes, parameters, fields and event names this org still uses (GET " +
    "/deprecations): what, calls in the window, last seen, by which user or key, what to use " +
    "instead, the sunset date and days left, soonest sunset first. clean: true means nothing " +
    "deprecated was used and no SDK version is below its minimum. Check it before a release " +
    "and fix what it lists before its sunset. SDK symbols are not reported here; they warn in " +
    "the caller's own logs with a BV-DEP code.",
  inputSchema: obj({
    orgId: S.org,
    days: { type: "integer", minimum: 1, maximum: 90, description: "Window in days (default 30)" },
  }),
  run: (a, c) =>
    deprecations(c, orgOf(a, c), typeof a.days === "number" ? Math.trunc(a.days) : undefined),
};
