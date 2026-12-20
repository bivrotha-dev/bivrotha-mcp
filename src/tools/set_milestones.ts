import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-18). */
export const tool: Tool = {
  name: "set_milestones",
  access: "write",
  toolset: "people",
  op: "PUT /milestones",
  idempotent: true,
  description:
    "Replace the org's milestones, in stage order (at most 50). Each is {key, event, where?, aspect?, stageValue?, scope?}: the first time a person sends the event the platform writes one milestone_reached change and webhook, stamps the date aspect and moves the stage aspect. A new or changed milestone is replayed over stored events (not into aspects); a removed or changed one loses its reached times. Needs property.manage. Read the saved list first with list_milestones.",
  inputSchema: obj(
    {
      orgId: S.org,
      stageAspect: { type: "string", description: "An enum aspect that holds the stage" },
      milestones: {
        type: "array",
        maxItems: 50,
        items: {
          type: "object",
          required: ["key", "event"],
          properties: {
            key: { type: "string", pattern: "^[a-z0-9_]{1,64}$" },
            event: { type: "string" },
            where: { type: "array", items: { type: "object" } },
            aspect: { type: "string" },
            stageValue: { type: "string" },
            scope: { type: "string", enum: ["profile", "group"] },
          },
        },
      },
    },
    ["milestones"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/milestones?${orgQuery(orgOf(a, c))}`,
      put({ ...(a.stageAspect ? { stageAspect: a.stageAspect } : {}), milestones: a.milestones }),
    ),
};
