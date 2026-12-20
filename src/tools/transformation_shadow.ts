import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: transformations (IN-60). */
export const tool: Tool = {
  name: "transformation_shadow",
  access: "write",
  toolset: "events",
  output: OUT.transformation_shadow,
  description:
    "Try an inactive version of a transformation on live events without applying it " +
    "(/transformations/{name}/versions/{version}/shadow). action status (default) reads what the " +
    "shadow runs did: runs, failures, wouldDrop, changedVsActive and a sample of the events that " +
    "differed. start runs the version for minutes (1 to 1440) next to the active chain: its output " +
    "is never stored and its failures are never quarantined; one version of a name at a time; the " +
    "active version cannot be shadowed. stop ends the window early.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", description: "The transformation's name" },
      version: { type: "integer", minimum: 1 },
      action: { type: "string", enum: ["status", "start", "stop"] },
      minutes: { type: "integer", minimum: 1, maximum: 1440, description: "For start" },
    },
    ["name", "version"],
  ),
  run: (a, c) => {
    const path = `/transformations/${enc(str(a, "name"))}/versions/${Number(a.version)}/shadow`;
    const q = orgQuery(orgOf(a, c));
    const action = a.action ?? "status";
    if (action === "start") {
      if (typeof a.minutes !== "number") throw new Error("minutes is required to start");
      return mgmt(c, `${path}?${q}`, {
        method: "POST",
        body: JSON.stringify({ minutes: a.minutes }),
      });
    }
    if (action === "stop") return mgmt(c, `${path}?${q}`, { method: "DELETE" });
    if (action !== "status") throw new Error("action is status, start or stop");
    return mgmt(c, `${path}?${q}`);
  },
};
