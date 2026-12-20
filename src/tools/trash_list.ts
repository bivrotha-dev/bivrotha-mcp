import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: configuration as code (OP-72): what was deleted in the last 7 days. */
export const tool: Tool = {
  name: "trash_list",
  access: "read",
  toolset: "config",
  op: "GET /trash",
  description:
    "Configuration deleted in the last 7 days (GET /trash), newest first: id, kind (audiences, " +
    "flags, schemas, ...), name, deletedAt and restorableUntil. Pass id to read one entry as the " +
    "config file writes the resource (GET /trash/{id}). To create it again the user runs " +
    "`bivrotha restore <id>`, which uses the create path of the kind.",
  inputSchema: obj({
    orgId: S.org,
    id: S.uuid,
    kind: S.str,
    limit: { type: "integer", minimum: 1, maximum: 500 },
  }),
  run: (a, c) =>
    a.id
      ? mgmt(c, `/trash/${encodeURIComponent(String(a.id))}?${orgQuery(orgOf(a, c))}`)
      : mgmt(
          c,
          `/trash?${orgQuery(orgOf(a, c), {
            kind: typeof a.kind === "string" ? a.kind : undefined,
            limit: a.limit === undefined ? undefined : String(a.limit),
          })}`,
        ),
};
