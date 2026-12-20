import { enc, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations. */
export const tool: Tool = {
  name: "destination_data_flow",
  access: "read",
  toolset: "config",
  output: OUT.destination_data_flow,
  description:
    "What a destination received (GET /destinations/{id}/data-flow): events sent per consent purpose " +
    "with the number of receipts, per country and per field name, with the vendor and its role " +
    "(processor, independent_controller, joint_controller). Field names only, never a value. " +
    "Without an id it covers every destination of the organization (GET /destinations/data-flow), " +
    "or of one group with groupId. `recordingSince` is the first day recorded. Use it to answer " +
    "which personal data goes to which vendor, for what purpose and where.",
  inputSchema: obj({
    orgId: S.org,
    id: { type: "string", description: "Destination id; omit for the whole organization" },
    groupId: { type: "string", description: "Without an id: only the destinations of this group" },
    from: { type: "string", description: "First UTC day (a date); default 30 days before `to`" },
    to: { type: "string", description: "End of the window, exclusive (a date); default tomorrow" },
  }),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c), {
      from: typeof a.from === "string" ? a.from : undefined,
      to: typeof a.to === "string" ? a.to : undefined,
      ...(a.id === undefined && typeof a.groupId === "string"
        ? { "filter[groupId]": a.groupId }
        : {}),
    });
    const path =
      typeof a.id === "string" ? `/destinations/${enc(a.id)}/data-flow` : "/destinations/data-flow";
    return mgmt(c, `${path}?${q}`);
  },
};
