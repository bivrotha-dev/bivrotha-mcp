import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: lookalikes (docs/lookalikes.md#privacy-budget): today's privacy budget per property. */
export const tool: Tool = {
  name: "lookalike_budget",
  access: "read",
  toolset: "analytics",
  op: "GET /lookalike/budget",
  description:
    "Today's lookalike privacy budget per property: epsilon spent against the daily cap (100,000) and answers used against theirs (1,000,000), each with spent, limit and remaining, `ratio` (the larger share used) and `level` (ok, warning from 80%, critical from 95%, exhausted at 100%), plus `resetAt` (00:00 UTC). Past the cap the edge answers status budget_exhausted with retryAfter. A repeat of an earlier answer within 15 minutes spends nothing. `propertyId` narrows to one property.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: { type: "string", description: "Only this property" },
    },
    [],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/lookalike/budget?${orgQuery(orgOf(a, c), {
        propertyId: typeof a.propertyId === "string" ? a.propertyId : undefined,
      })}`,
    ),
};
