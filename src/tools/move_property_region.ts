import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-Q9). */
export const tool: Tool = {
  name: "move_property_region",
  access: "sensitive",
  toolset: "config",
  op: "POST /properties/{id}/region-move",
  description:
    "Move a property's data to another region's cell (owners; the approval gate of dataRegion applies). The data is copied and verified, the property is pinned to the new region (the old edge then answers 421 wrong_region), the old copy is erased and a signed deletion record is written. 202 with the move; read it with get_property_region_move. 409 region_not_live while the target region has no cell. Needs confirm: true.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      toRegion: { type: "string", enum: ["us", "eu", "uk", "apac"] },
      window: { type: "string", description: "ISO time: do not start before it" },
      confirm: { type: "boolean" },
    },
    ["propertyId", "toRegion", "confirm"],
  ),
  run: (a, c) => {
    if (a.confirm !== true) throw new Error("confirm: true is required");
    return mgmt(
      c,
      `/properties/${enc(str(a, "propertyId"))}/region-move?${orgQuery(orgOf(a, c))}`,
      post({
        toRegion: str(a, "toRegion"),
        ...(typeof a.window === "string" && a.window ? { window: { from: a.window } } : {}),
      }),
    );
  },
};
