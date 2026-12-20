import { mgmt, obj } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation (OP-87). */
export const tool: Tool = {
  name: "get_outbound_addresses",
  access: "read",
  toolset: "billing",
  op: "GET /meta/outbound-addresses",
  description:
    "The addresses every outbound request of the platform (webhooks, alerts, destination deliveries, catalog feeds) comes from, as CIDRs, with the user-agent of each kind and an announced change: nextChange {at, addresses} is published at least 30 days before it applies and both lists are valid until then. Use it to build or check a customer's allow list. Public (GET /meta/outbound-addresses).",
  inputSchema: obj({}),
  run: (_a, c) => mgmt(c, "/meta/outbound-addresses"),
};
