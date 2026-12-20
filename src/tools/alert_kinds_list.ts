import { mgmt, obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (docs/integrations/alerting.md, alert kinds). */
export const tool: Tool = {
  name: "alert_kinds_list",
  access: "read",
  toolset: "config",
  op: "GET /observability/alert-kinds",
  description:
    "Every alert kind (GET /observability/alert-kinds): severity, scope (property or org), category (pipeline, " +
    "privacy, security, delivery, quota, api), what it means, the rule it starts from (threshold, window, what " +
    "the threshold counts) and a payloadExample, the body an alert channel receives for it. Use it to pick the " +
    "kind for alert_rules_set or an alert channel filter. Public; needs no org.",
  inputSchema: obj({}),
  run: (_a, c) => mgmt(c, "/observability/alert-kinds"),
};
