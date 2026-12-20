import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "delete_computed_trait",
  access: "sensitive",
  toolset: "people",
  op: "DELETE /computed-traits",
  destructive: true,
  preview: (a) =>
    `Delete the computed trait "${String(a.name)}": profiles stop returning it and audiences that use it stop matching.`,
  description:
    "Remove a computed trait (DELETE /computed-traits?name). Audiences that read it stop matching and the value disappears from every profile. A trait that a formula trait reads cannot be deleted: the answer is 409 in_use naming the formula. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, name: S.str, confirm: S.confirm }, ["name"]),
  run: (a, c) =>
    mgmt(c, `/computed-traits?${orgQuery(orgOf(a, c), { name: str(a, "name") })}`, {
      method: "DELETE",
    }),
};
