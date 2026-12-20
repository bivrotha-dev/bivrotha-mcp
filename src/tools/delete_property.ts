import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-20). */
export const tool: Tool = {
  name: "delete_property",
  access: "sensitive",
  toolset: "config",
  op: "DELETE /properties/{id}",
  destructive: true,
  preview: (a) =>
    `Delete property ${String(a.propertyId)}: ingest and lookups stop at once and its API keys are revoked; ` +
    "its data is kept for 30 days and can be brought back with restore_property, then purged with a signed deletion record.",
  description:
    "Delete a property for 30 days (DELETE /properties/{id}). Answers {id, deletedAt, purgeAfter, restoreUntil}. " +
    "Ingest and lookups on its keys stop at once; restore_property brings it back until restoreUntil. " +
    "409 property_has_active_keys while a key is active: revoke the keys first. Needs the user's confirmation (confirmationToken). " +
    "To remove the data at once, use purge_property.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property, confirm: S.confirm }, ["propertyId"]),
  run: (a, c) =>
    mgmt(c, `/properties/${enc(str(a, "propertyId"))}?${orgQuery(orgOf(a, c))}`, {
      method: "DELETE",
    }),
};
