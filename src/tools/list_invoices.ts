import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_invoices",
  access: "read",
  toolset: "billing",
  op: "GET /billing/invoices",
  description:
    "The org's invoices, newest first (GET /billing/invoices). A read: an invoice is issued by the " +
    "hourly month close, within an hour of the month ending. Each has its number, currency, tax, " +
    "billTo, poNumber, the plans the month was priced on (segments), documentUrl, pdfUrl and " +
    "chargeStatus (computed: a statement, charged: a bill).",
  inputSchema: obj({ orgId: S.org }),
  run: (a, c) => mgmt(c, `/billing/invoices?${orgQuery(orgOf(a, c))}`),
};
