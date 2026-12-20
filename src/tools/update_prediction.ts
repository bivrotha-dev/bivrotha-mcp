import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "update_prediction",
  access: "write",
  toolset: "people",
  op: "PUT /predictions/{name}",
  idempotent: true,
  description:
    "Create or edit the spec of the model `name` (PUT /predictions/{name}); an edit retrains the model, and its scores are replaced on the next prediction pass. Read the current spec with get_prediction first and send the whole spec back with the change. " +
    "ifMatch is the ETag the API sent with that read: the edit then fails with 412 when someone changed the model in between. Without it the edit applies over whatever is stored.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { ...S.str, description: "The model's name" },
      spec: {
        type: "object",
        description:
          "The full model spec (camelCase or snake_case); `name` may be left out. `anchor: {event, observe_hours}` scores each person once, observe_hours after their first `event`",
      },
      ifMatch: { type: "string", description: "ETag of the read this edit is based on" },
    },
    ["name", "spec"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/predictions/${enc(str(a, "name"))}?${orgQuery(orgOf(a, c))}`,
      { method: "PUT", ...json(a.spec) },
      typeof a.ifMatch === "string" && a.ifMatch ? { "if-match": a.ifMatch } : {},
    ),
};
