import { mgmt, obj, orgOf, post, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: consent and erasure (docs/consent/revoke.md, "What an erase reaches"). */
export const tool: Tool = {
  name: "erase_subject",
  access: "sensitive",
  toolset: "people",
  op: "POST /dsr",
  preview: (a) =>
    a.scope === "property"
      ? `Erase subject "${String(a.subject)}" from property ${String(a.propertyId)} only: its events, identifiers, receipts and trait contributions there go for good and the property is tombstoned for the person; the profile stays for the org's other properties.`
      : `Erase subject "${String(a.subject)}" from every property of the org for good: events, profile, identifiers and receipts go and the person is tombstoned.`,
  description:
    "Erase a person (a delete data-subject request, POST /dsr). scope org (default) erases the " +
    "person from every property. scope property needs propertyId and erases the person from that " +
    "property only: its events, identifiers, receipts and what it added to the profile go, a " +
    "tombstone is written for that property (new events of the person there are dropped), and the " +
    "profile and consent held on the org's other properties stay. Use property to close one " +
    "account, for example a seller account, while keeping the person's buyer history. Needs confirm: true.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      scope: { type: "string", enum: ["org", "property"] },
      propertyId: S.property,
      confirm: S.confirm,
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/dsr",
      post({
        orgId: orgOf(a, c),
        kind: "delete",
        subject: str(a, "subject"),
        ...(typeof a.scope === "string" ? { scope: a.scope } : {}),
        ...(typeof a.propertyId === "string" ? { propertyId: a.propertyId } : {}),
      }),
    ),
};
