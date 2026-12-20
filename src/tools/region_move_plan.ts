import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (CS-58). */
export const tool: Tool = {
  name: "region_move_plan",
  access: "read",
  toolset: "config",
  op: "POST /region-moves",
  description:
    "Dry run of moving a property's data (or, without propertyId, the whole organization's) to another region: the rows per store that would be copied and erased at the source, the stores that stay, an estimated time and the blockers (region_not_live, dsr_open, wrong_region, move_pending). Changes nothing. Starting the move is POST /region-moves (not offered here: use the CLI or the dashboard).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      to: { type: "string", enum: ["us", "eu", "uk", "apac"] },
    },
    ["to"],
  ),
  run: (a, c) => {
    const orgId = orgOf(a, c);
    return mgmt(
      c,
      `/region-moves?${orgQuery(orgId)}`,
      post({
        orgId,
        to: str(a, "to"),
        dryRun: true,
        ...(typeof a.propertyId === "string" && a.propertyId ? { propertyId: a.propertyId } : {}),
      }),
    );
  },
};
