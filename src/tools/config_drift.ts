import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: config as code (docs/config-as-code.md, "State, drift and locking"). */
export const tool: Tool = {
  name: "config_drift",
  access: "read",
  toolset: "config",
  op: "GET /config/drift",
  description:
    "Resources a config file manages that someone edited outside the file since the last `bivrotha apply`: a dashboard edit, or a write by a token that is not the applier. Each item has kind, name (the key in the file), source, appliedBy, appliedAt, editedAt, editedBy and editedVia (dashboard or token). Newest first; an apply of the file overwrites the edit, `--on-drift adopt` keeps it.",
  inputSchema: obj({
    orgId: S.org,
    limit: { type: "integer", minimum: 1, maximum: 200, description: "Page size (default 200)" },
    cursor: { type: "string", description: "nextCursor of the previous page" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/config/drift?${orgQuery(orgOf(a, c), {
        limit: typeof a.limit === "number" ? String(a.limit) : undefined,
        cursor: typeof a.cursor === "string" ? a.cursor : undefined,
      })}`,
    ),
};
