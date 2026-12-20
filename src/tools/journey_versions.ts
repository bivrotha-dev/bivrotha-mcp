import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "journey_versions",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/{id}/versions",
  description:
    "The published versions of a journey, newest first (GET /journeys/{id}/versions): who published each and why, " +
    "the version a rollback copied (sourceVersion), how many people are active on it and how many sends it made. " +
    "Use journey_version to read one definition and journey_activate to roll back.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      limit: { type: "integer", minimum: 1, maximum: 200 },
      cursor: S.str,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/versions?${orgQuery(orgOf(a, c), {
        limit: typeof a.limit === "number" ? String(a.limit) : undefined,
        cursor: typeof a.cursor === "string" ? a.cursor : undefined,
      })}`,
    ),
};
