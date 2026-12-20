import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "journey_version",
  access: "read",
  toolset: "audiences",
  op: "GET /journeys/{id}/versions/{version}",
  description:
    "One published version of a journey with its definition (GET /journeys/{id}/versions/{version}). " +
    "With against, the answer is instead what that version changed against another one " +
    "(GET /journeys/{id}/versions/{version}/diff): the steps added, removed and changed, and the top-level fields that differ.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      version: { type: "integer", minimum: 1 },
      against: {
        type: "integer",
        minimum: 1,
        description: "Compare with this version instead of reading the definition",
      },
      case: { type: "string", enum: ["camel", "snake", "both"] },
    },
    ["id", "version"],
  ),
  run: (a, c) => {
    const base = `/journeys/${enc(str(a, "id"))}/versions/${Number(a.version)}`;
    return typeof a.against === "number"
      ? mgmt(c, `${base}/diff?${orgQuery(orgOf(a, c), { against: String(a.against) })}`)
      : mgmt(c, `${base}?${orgQuery(orgOf(a, c), { case: opt(a, "case") })}`);
  },
};
