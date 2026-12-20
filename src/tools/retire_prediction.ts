import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "retire_prediction",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /predictions/{name}",
  preview: (a) =>
    `Retire the model "${String(a.name)}": it stops training and scoring, and audiences that read predicted.${String(a.name)} stop matching. Its score and drift history are kept.`,
  description:
    "Retire a predictive model (DELETE /predictions/{name}): it stops training and scoring and leaves the profile's predictions; the history is kept. Audiences and flags that read its score stop matching. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    { orgId: S.org, name: { ...S.str, description: "The model's name" }, confirm: S.confirm },
    ["name"],
  ),
  run: (a, c) =>
    mgmt(c, `/predictions/${enc(str(a, "name"))}?${orgQuery(orgOf(a, c))}`, { method: "DELETE" }),
};
