import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "audience_history",
  access: "read",
  toolset: "audiences",
  op: "GET /audiences/{id}",
  description:
    "Daily size history of an audience (entered, exited, size), kept 800 days. Pass historyDays (1 to 800) or from and to (YYYY-MM-DD, UTC, at most 800 days apart). Returns the audience's history array.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", format: "uuid" },
      historyDays: { type: "integer", minimum: 1, maximum: 800 },
      from: { type: "string", format: "date" },
      to: { type: "string", format: "date" },
    },
    ["id"],
  ),
  run: async (a, c) => {
    const hd = a.historyDays === undefined ? undefined : String(a.historyDays);
    const out = (await mgmt(
      c,
      `/audiences/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c), { historyDays: hd, from: opt(a, "from"), to: opt(a, "to") })}`,
    )) as {
      history?: unknown;
    };
    return out?.history ?? [];
  },
};
