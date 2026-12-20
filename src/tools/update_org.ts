import { enc, json, mgmt, obj, orgOf, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const emails = {
  type: "array",
  items: { type: "string", format: "email" },
  maxItems: 10,
  description: "Up to 10 addresses; the list replaces the category's current one",
};

/** Group: orientation. */
export const tool: Tool = {
  name: "update_org",
  access: "write",
  toolset: "config",
  op: "PATCH /orgs/{id}",
  description:
    "Change the org's legal name, display name, jurisdictions or notice contacts (PATCH /orgs/{id}). " +
    "`contacts` says who Bivrotha emails: technical (deprecations, incidents, key expiry), billing " +
    "(quota warnings and invoices), security (incidents, breaches), privacy (breaches, sub-processors, " +
    "DPA updates). A category sent replaces its list, a category left out keeps it, and an empty " +
    "category goes to the org owners. Sending contacts also confirms them. `reportingCurrency` " +
    "(an ISO 4217 code with a daily rate, else 400 unknown_currency; null clears it) is the " +
    "currency events stored from then on also carry their amount in, and the one revenue_report " +
    "`total`, analytics and lifetime value are shown in.",
  inputSchema: obj({
    orgId: S.org,
    legalName: { type: "string", minLength: 2, maxLength: 200 },
    displayName: { type: ["string", "null"], maxLength: 120 },
    jurisdictions: { type: "array", items: { type: "string", minLength: 2, maxLength: 2 } },
    reportingCurrency: { type: ["string", "null"], pattern: "^[A-Za-z]{3}$" },
    contacts: {
      type: "object",
      properties: { technical: emails, billing: emails, security: emails, privacy: emails },
      additionalProperties: false,
    },
  }),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/orgs/${enc(orgOf(a, c))}`, { method: "PATCH", ...json(body) });
  },
};
