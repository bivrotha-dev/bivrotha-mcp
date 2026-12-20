import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: people (docs/concepts/identity.md, Changing or removing an email or phone). */
export const tool: Tool = {
  name: "list_identity_contacts",
  access: "read",
  toolset: "people",
  op: "GET /identity/contacts",
  description:
    "A subject's emails and phone numbers as masked hints (o***@example.com, +1***23) with the " +
    "id to pass to remove_identity_contact, when each was added and by which event. The raw " +
    "value is never returned. Only contacts sent since masked hints were recorded are listed.",
  inputSchema: obj({ orgId: S.org, subject: S.str }, ["subject"]),
  run: (a, c) =>
    mgmt(c, `/identity/contacts?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`),
};
