import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: billing (OP-50). */
export const tool: Tool = {
  name: "get_billing_portal",
  access: "read",
  toolset: "billing",
  op: "GET /billing/portal",
  description:
    "A one-visit link to the payment provider's customer portal, where an owner manages payment " +
    "methods and tax ids and downloads the provider's invoices (GET /billing/portal). It changes " +
    "nothing by itself. Needs org.manage. 409 no_billing_account before the first paid plan; " +
    "409 billed_by_linked_org for an org that pays through another org.",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing/portal?${orgQuery(orgOf(a, c))}`),
};
