import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/integrations/alerting.md, alert rules). */
export const tool: Tool = {
  name: "alert_rules_get",
  access: "read",
  toolset: "config",
  op: "GET /observability/rules",
  description:
    "The alert rules in force (GET /observability/rules): every alert kind with its threshold, reading window, " +
    "severity, mute and re-notify interval, where the value comes from (default, org or property) and the default. " +
    "Give propertyId for one property's rules, none for the org's. `warning` says when no active channel receives " +
    "critical alerts of some properties. Change them with alert_rules_set.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }),
  run: (a, c) =>
    mgmt(c, `/observability/rules?${orgQuery(orgOf(a, c), { propertyId: opt(a, "propertyId") })}`),
};
