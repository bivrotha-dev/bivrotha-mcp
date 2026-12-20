import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: transformations (IN-60). */
export const tool: Tool = {
  name: "transformation_stats",
  access: "read",
  toolset: "events",
  op: "GET /transformations/{id}/stats",
  description:
    "How often one transformation ran in the last hours (GET /transformations/{name}/stats): runs, " +
    "failures, dropped, changed, failureRate, p50, p95 and max run time in microseconds (exact to a " +
    "factor of two) and an hourly series. hours is 1 to 720 (default 24); version narrows it to one " +
    "version.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", description: "The transformation's name" },
      hours: { type: "integer", minimum: 1, maximum: 720 },
      version: { type: "integer", minimum: 1 },
    },
    ["name"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/transformations/${enc(str(a, "name"))}/stats?${orgQuery(orgOf(a, c), {
        hours: a.hours === undefined ? undefined : String(a.hours),
        version: a.version === undefined ? undefined : String(a.version),
      })}`,
    ),
};
