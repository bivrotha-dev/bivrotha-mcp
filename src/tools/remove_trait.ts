import { mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-12). */
export const tool: Tool = {
  name: "remove_trait",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /profiles/traits",
  destructive: true,
  preview: (a) =>
    `Remove the trait "${String(a.key)}" from subject "${String(a.subject)}": the value is deleted from its profile (the history keeps that it was removed).`,
  description:
    "Remove one customer trait of a subject. Queued as a traits event with null for the key, so it runs in order with the person's other events (answers with the event id; event_fate shows how it settled). " +
    "Removing an aspect also removes the values derived from it. The history row names the member who removed it. Needs confirm: true.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      key: { type: "string", pattern: "^[A-Za-z][A-Za-z0-9_.]{0,63}$" },
      confirm: S.confirm,
    },
    ["subject", "key"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/traits?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        key: str(a, "key"),
        property: opt(a, "propertyId") ?? c.propertyId,
      })}`,
      { method: "DELETE" },
    ),
};
