import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-20). */
export const tool: Tool = {
  name: "purge_property",
  access: "sensitive",
  toolset: "config",
  op: "DELETE /properties/{id}",
  destructive: true,
  preview: (a) =>
    `Delete property ${String(a.propertyId)} and erase all its data NOW, with no 30 days to restore it. ` +
    "A signed deletion record is kept (get it with the property's deletion-record).",
  description:
    "Delete a property and erase its events, profiles and records at once (DELETE /properties/{id}?purge=now), " +
    "sending X-Confirm-Purge with the property id. Owners only (403 otherwise); nothing is deleted when the " +
    "confirmation is refused. Answers {id, deletedAt, purgeAfter, restoreUntil, purged: true}; the signed deletion " +
    "record stays. Cannot be undone. Needs the user's confirmation (confirmationToken). Use delete_property to keep the data 30 days.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property, confirm: S.confirm }, ["propertyId"]),
  run: (a, c) => {
    const id = str(a, "propertyId");
    return mgmt(
      c,
      `/properties/${enc(id)}?${orgQuery(orgOf(a, c), { purge: "now" })}`,
      { method: "DELETE" },
      { "x-confirm-purge": id },
    );
  },
};
