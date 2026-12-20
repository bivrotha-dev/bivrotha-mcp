import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-21). */
export const tool: Tool = {
  name: "move_property",
  access: "sensitive",
  toolset: "config",
  op: "POST /properties/{id}/move",
  preview: (a) =>
    a.dryRun === false
      ? `Ask to move property ${String(a.propertyId)} to organization ${String(a.toOrgId)}${a.accept === true ? " and accept the move at once" : ""}. The property's keys, hostnames, schemas and settings go with it.`
      : `Report what moving property ${String(a.propertyId)} to organization ${String(a.toOrgId)} would do; nothing moves.`,
  description:
    "Ask to move a property to another organization of the same region (owners of the source org). The property keeps its id, public key and domains; keys, hostnames, schemas and settings move with it; events, profiles and consent receipts stay with the source org unless history is replay. dryRun defaults to TRUE and answers what would move, what would stay and the blockers; send dryRun: false to ask: the move waits for an owner of the target to accept (accept_property_move), or moves at once with accept: true when the caller owns both orgs. Errors: move_refused_region, move_pending, plan_limit_reached.",
  inputSchema: obj(
    {
      orgId: { ...S.org, description: "The SOURCE org" },
      propertyId: S.property,
      toOrgId: { type: "string", description: "The organization that receives the property" },
      dryRun: { type: "boolean", description: "Default true: report only" },
      accept: { type: "boolean", description: "Accept at once; needs owner rights in both orgs" },
      history: { type: "string", enum: ["none", "replay"] },
      deleteSource: {
        type: "boolean",
        description: "With history replay: erase the events from the source org afterwards",
      },
    },
    ["propertyId", "toOrgId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/properties/${enc(str(a, "propertyId"))}/move?${orgQuery(orgOf(a, c))}`,
      post({
        toOrgId: str(a, "toOrgId"),
        dryRun: a.dryRun !== false,
        ...(a.accept === true ? { accept: true } : {}),
        ...(a.history === "replay" ? { history: "replay" } : {}),
        ...(a.deleteSource === true ? { deleteSource: true } : {}),
      }),
    ),
};
