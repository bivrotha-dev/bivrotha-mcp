import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: data leaves the platform). */
export const tool: Tool = {
  name: "resume_destination",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations/{id}/resume",
  openWorld: true,
  preview: (a) =>
    `Resume destination ${String(a.id)}: the events it holds are sent to it at once, in order.`,
  description:
    "Resume a destination the delivery worker paused (POST /destinations/{id}/resume): the pause and " +
    "failure counters are cleared and the events it held (up to 72 hours of them) are sent at once. " +
    "Use it after fixing the receiver; a destination whose credentials were refused " +
    "(health.state needs_reauth) is resumed by update_destination with the new config as well. " +
    "Returns the destination with its new health. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    { orgId: S.org, id: { type: "string", description: "Destination id" }, confirm: S.confirm },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/destinations/${enc(str(a, "id"))}/resume?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
    }),
};
