import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_support_tickets",
  access: "read",
  toolset: "billing",
  op: "GET /support/tickets",
  description:
    "The org's support tickets, newest first (GET /support/tickets): id (SUP-n), subject, severity, status " +
    "and when the first response is due. A ticket's full text and attached requests are at /support/tickets/{id}.",
  inputSchema: obj({
    orgId: S.org,
    limit: { type: "integer", minimum: 1, maximum: 200 },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/support/tickets?${orgQuery(orgOf(a, c), { limit: typeof a.limit === "number" ? String(a.limit) : undefined })}`,
    ),
};
