import { enc, mgmt, obj, orgOf, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "journey_activate",
  access: "write",
  toolset: "audiences",
  op: "POST /journeys/{id}/versions/{version}/activate",
  description:
    "Roll a journey back to an earlier version (POST /journeys/{id}/versions/{version}/activate): the definition of that " +
    "version is published again as the next version (sourceVersion says which), so the history stays linear. " +
    "running says what happens to the people on the versions in between: stay (default, they finish on their version), " +
    "move (continue at the step of the same name with the wait restarted), restart (start at the first step) or " +
    "exit (end them). dryRun: true validates and changes nothing. Needs journeys.publish.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      version: { type: "integer", minimum: 1 },
      running: { type: "string", enum: ["stay", "move", "restart", "exit"] },
      dryRun: { type: "boolean", description: "Validate; change nothing" },
    },
    ["id", "version"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/versions/${Number(a.version)}/activate${a.dryRun ? "?dryRun=1" : ""}`,
      post({
        orgId: orgOf(a, c),
        ...(typeof a.running === "string" ? { running: a.running } : {}),
      }),
    ),
};
