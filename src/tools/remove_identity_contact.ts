import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: people (docs/concepts/identity.md, Changing or removing an email or phone). */
export const tool: Tool = {
  name: "remove_identity_contact",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /identity/contacts/{id}",
  destructive: true,
  preview: (a) =>
    `Remove contact "${String(a.id)}" from subject "${String(a.subject)}": it stops resolving to this person and events carrying it no longer link to them.`,
  description:
    "Remove one email or phone from a subject by the id list_identity_contacts returned. Events " +
    "that carry it no longer resolve to the subject; history is kept. 404 not_found when it is " +
    "not the subject's. Recorded in the audit log as identity.contact_remove. Needs confirm: true.",
  inputSchema: obj({ orgId: S.org, subject: S.str, id: S.str, confirm: S.confirm }, [
    "subject",
    "id",
  ]),
  run: (a, c) =>
    mgmt(
      c,
      `/identity/contacts/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c), { subject: str(a, "subject") })}`,
      { method: "DELETE" },
    ),
};
