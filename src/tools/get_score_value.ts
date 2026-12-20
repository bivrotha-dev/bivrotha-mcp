import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-23). */
export const tool: Tool = {
  name: "get_score_value",
  access: "read",
  toolset: "people",
  op: "GET /scores/{name}/values",
  description:
    "One profile's value of a formula score (GET /scores/{name}/values?subject=): the score, its band, what each term read and contributed, and recent history. status is not_scored while the profile has none.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string" },
      subject: { type: "string", description: "The profile's subject reference" },
      limit: {
        type: "integer",
        minimum: 1,
        maximum: 400,
        description: "History points (default 30)",
      },
    },
    ["name", "subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/scores/${enc(str(a, "name"))}/values?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        ...(a.limit ? { limit: String(a.limit) } : {}),
      })}`,
    ),
};
