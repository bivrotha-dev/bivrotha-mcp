import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-18). */
export const tool: Tool = {
  name: "list_milestones",
  access: "read",
  toolset: "people",
  op: "GET /milestones",
  description:
    "The org's milestones in stage order (the first-time events: signup, first listing, first sale), each with its event, conditions, aspect and stage value. stats=true adds how many subjects reached each and the median days from the milestone before it.",
  inputSchema: obj({ orgId: S.org, stats: { type: "boolean" } }, []),
  run: (a, c) =>
    mgmt(
      c,
      `/milestones?${orgQuery(orgOf(a, c), { stats: a.stats === true ? "true" : undefined })}`,
    ),
};
