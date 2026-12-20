import { enc, json, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/integrations/alerting.md, test a channel). */
export const tool: Tool = {
  name: "alert_channel_test",
  access: "write",
  toolset: "config",
  op: "POST /observability/channels/{id}/test",
  description:
    "Send a test alert through one channel (POST /observability/channels/{id}/test) and see what its endpoint answered: " +
    "delivered, the HTTP status, the first 2 KB of the body, the request id the receiver shows and whether it was signed. " +
    "A failing endpoint answers delivered: false with its status. The channel's filter applies, so give kind, severity and " +
    "propertyId to test the route a real alert would take (reason `filtered` says the filter held it back). A paging tool gets a " +
    "firing test followed by a resolve unless you give status. 10 tests a minute per channel.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "Channel id" },
      kind: { type: "string", description: "An alert kind or `test` (default)" },
      severity: { enum: ["info", "warning", "critical"] },
      propertyId: S.property,
      status: { enum: ["firing", "resolved"] },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/observability/channels/${enc(str(a, "id"))}/test?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      ...json(
        Object.fromEntries(
          ["kind", "severity", "propertyId", "status"]
            .filter((k) => opt(a, k) !== undefined)
            .map((k) => [k, a[k]]),
        ),
      ),
    }),
};
