import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-21). */
export const tool: Tool = {
  name: "accept_property_move",
  access: "sensitive",
  toolset: "config",
  op: "POST /properties/moves/{moveId}/accept",
  description:
    "Accept (decision accept) or decline (reject) a property move that another org asked for; an owner of the TARGET org (orgId is the target). Accepting changes the property's organization in one transaction; its key ids and secrets are unchanged. Needs confirm: true.",
  inputSchema: obj(
    {
      orgId: { ...S.org, description: "The TARGET org" },
      moveId: { type: "string" },
      decision: { type: "string", enum: ["accept", "reject"] },
      reason: { type: "string", description: "With reject: what the source sees" },
      confirm: { type: "boolean" },
    },
    ["moveId", "decision", "confirm"],
  ),
  run: (a, c) => {
    if (a.confirm !== true) throw new Error("confirm: true is required");
    const reject = a.decision === "reject";
    return mgmt(
      c,
      `/properties/moves/${enc(str(a, "moveId"))}/${reject ? "reject" : "accept"}?${orgQuery(orgOf(a, c))}`,
      // no body unless a reason is sent: the shared fixture's request has none
      reject && typeof a.reason === "string" ? post({ reason: a.reason }) : { method: "POST" },
    );
  },
};
