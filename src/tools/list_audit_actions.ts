import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: security. */
export const tool: Tool = {
  name: "list_audit_actions",
  access: "read",
  toolset: "config",
  op: "GET /audit/actions",
  description:
    "Every action the audit log records (GET /audit/actions): the action name, which log it is in (admin or data), " +
    "what writes it, what its target is and what it means. Use it to pick the action filter of list_audit.",
  inputSchema: obj({ orgId: S.org, log: { type: "string", enum: ["admin", "data"] } }),
  run: (a, c) => mgmt(c, `/audit/actions?${orgQuery(orgOf(a, c), { log: opt(a, "log") })}`),
};
