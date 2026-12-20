import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: import runs (EV-96). */
export const tool: Tool = {
  name: "import_list",
  access: "read",
  toolset: "events",
  op: "GET /imports",
  description:
    "Import runs of the org, newest first, with status and row counters. Filter by propertyId and status; pass nextCursor back as cursor for the next page.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    status: { type: "string", enum: ["queued", "running", "completed", "failed", "cancelled"] },
    cursor: S.str,
    limit: { type: "integer", minimum: 1, maximum: 200 },
  }),
  run: (a, c) => {
    const extra: Record<string, string | undefined> = {};
    for (const k of ["propertyId", "status", "cursor"]) extra[k] = opt(a, k);
    if (a.limit !== undefined) extra.limit = String(a.limit);
    return mgmt(c, `/imports?${orgQuery(orgOf(a, c), extra)}`);
  },
};
