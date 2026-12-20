import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: security. */
export const tool: Tool = {
  name: "operator_access_list",
  access: "read",
  toolset: "config",
  op: "GET /operator-access",
  description:
    "The requests Bivrotha staff made for access to the org (GET /operator-access), newest first: the operator, " +
    "the reason and ticket, read or write scope, minutes, status (pending, active, denied, expired, revoked, ended), " +
    "who decided and when the grant ends. breakGlass marks an emergency grant opened by two operators. " +
    "Each step is also in list_audit with action operator.",
  inputSchema: obj({
    orgId: S.org,
    status: {
      type: "string",
      enum: ["pending", "active", "denied", "expired", "revoked", "ended"],
      description: "Only grants in this status",
    },
  }),
  run: (a, c) => {
    const status = opt(a, "status");
    return mgmt(
      c,
      `/operator-access?${orgQuery(orgOf(a, c), status ? { "filter[status]": status } : {})}`,
    );
  },
};
