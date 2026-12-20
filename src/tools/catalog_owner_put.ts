import { mgmt, obj, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog owners (MK-106). */
export const tool: Tool = {
  name: "catalog_owner_put",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs/owners",
  description:
    "Create or update 1-1000 owner (seller) records of a catalog: `status` (active, paused, suspended), `rating` (0 to 5, null clears it) and `attributes` (merged by key, null removes a key). A field you leave out is kept; a new owner is active. The items of a paused or suspended owner stay in the catalog and are left out of every recommend answer from the next call (a re-rank lists them in `removed` with reason owner_inactive); set the owner back to active to serve them again. Rules read the record as `owner.status`, `ownerRating` and `owner.<attribute>`. Use it to suspend a seller at once without touching their items.",
  inputSchema: obj(
    {
      catalog: S.str,
      owners: {
        type: "array",
        minItems: 1,
        maxItems: 1000,
        items: {
          type: "object",
          properties: {
            id: { type: "string", minLength: 1, maxLength: 256 },
            status: { type: "string", enum: ["active", "paused", "suspended"] },
            rating: { type: ["number", "null"], minimum: 0, maximum: 5 },
            attributes: { type: "object" },
          },
          required: ["id"],
        },
      },
    },
    ["owners"],
  ),
  run: (a, c) =>
    mgmt(c, "/catalogs/owners", put({ catalog: a.catalog ?? "default", owners: a.owners })),
};
