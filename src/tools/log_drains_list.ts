import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability. */
export const tool: Tool = {
  name: "log_drains_list",
  access: "read",
  toolset: "config",
  op: "GET /log-drains",
  description:
    "List the org's log drains (GET /log-drains): each ships one stream (requests, deliveries, alerts or audit) " +
    "to an HTTPS intake or an S3-compatible bucket. Shows the kind, stream, config, whether it is enabled, the " +
    "last error, the failure count and, for an https drain, the signingSecret its receiver verifies with. " +
    "Secret values are never shown. A drain with 50 failures in a row is switched off (disabledReason failures).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/log-drains?${orgQuery(orgOf(a, c))}`),
};
