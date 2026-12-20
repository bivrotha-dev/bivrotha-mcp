import { enc, listPages, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_taxonomy_proposals",
  access: "read",
  toolset: "events",
  op: "GET /taxonomy/proposals",
  description:
    "The taxonomy nodes this org proposed with their state (GET /taxonomy/proposals): pending, " +
    "approved or rejected, when they were filed and decided, and the reviewer's note. state keeps " +
    "one state. reviewTargetDays (5) is the published review target in business days. An approved " +
    "node is in list_taxonomy at once and usable for mapping at the next engine start. Page with " +
    "cursor, or all: true. id (the derived node id) answers that one proposal with its state and " +
    "reviewNote (GET /taxonomy/proposals/{id}).",
  inputSchema: obj({
    orgId: S.org,
    id: { type: "string", description: "One proposal by its derived node id" },
    state: { type: "string", enum: ["pending", "approved", "rejected"] },
    cursor: S.str,
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    all: S.all,
  }),
  run: (a, c) =>
    opt(a, "id")
      ? mgmt(c, `/taxonomy/proposals/${enc(opt(a, "id") ?? "")}?${orgQuery(orgOf(a, c))}`)
      : listPages(
          c,
          "/taxonomy/proposals",
          orgQuery(orgOf(a, c), {
            state: opt(a, "state"),
            cursor: opt(a, "cursor"),
            limit: a.limit === undefined ? undefined : String(a.limit),
          }),
          a.all === true,
        ),
};
