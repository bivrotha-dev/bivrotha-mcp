import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: transformations (IN-60). */
export const tool: Tool = {
  name: "test_transformation",
  access: "read",
  description:
    "Run a transformation on a sample and see before and after; nothing is stored " +
    "(POST /transformations/{name}/test). Give exactly one of event ({name, attributes, meta?}) and " +
    "recent ({limit 1..100, eventName?, propertyId?}): recent tries it on the newest events the edge " +
    "accepted and answers total, changed, failed, dropped and one result per event. version tests a " +
    "stored version; draft ({kind, spec | source, eventName?}) tests an unsaved one.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", description: "The transformation's name" },
      event: { type: "object", additionalProperties: true },
      recent: { type: "object", additionalProperties: true },
      version: { type: "integer", minimum: 1 },
      draft: { type: "object", additionalProperties: true },
    },
    ["name"],
  ),
  run: (a, c) =>
    mgmt(c, `/transformations/${enc(str(a, "name"))}/test?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify({
        event: a.event,
        recent: a.recent,
        version: a.version,
        draft: a.draft,
      }),
    }),
};
