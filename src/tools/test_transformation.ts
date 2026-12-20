import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: transformations (IN-60, DX-75). */
export const tool: Tool = {
  name: "test_transformation",
  access: "read",
  toolset: "events",
  op: "POST /transformations/{id}/test",
  description:
    "Run a transformation on a sample and see before and after; nothing is stored and nothing is sent " +
    "(POST /transformations/{name}/test). name is the transformation's name (`id` is accepted as the " +
    "same thing). Give exactly one of event ({name, attributes, meta?}; `sample` is accepted as the " +
    "same thing) and recent ({limit 1..100, eventName?, propertyId?}): recent tries it on the newest " +
    "events the edge accepted and answers total, changed, failed, dropped and one result per event. " +
    "The answer says whether the event would be dropped on purpose and which transformations run " +
    "with it. version tests a stored version; draft ({kind, spec | source, eventName?}) tests an " +
    "unsaved one.",
  inputSchema: obj({
    orgId: S.org,
    name: { type: "string", description: "The transformation's name" },
    id: { type: "string", description: "Alias of name" },
    event: { type: "object", additionalProperties: true },
    sample: { type: "object", additionalProperties: true, description: "Alias of event" },
    recent: { type: "object", additionalProperties: true },
    version: { type: "integer", minimum: 1 },
    draft: { type: "object", additionalProperties: true },
  }),
  run: (a, c) => {
    const name = typeof a.name === "string" && a.name ? a.name : str(a, "id");
    return mgmt(
      c,
      `/transformations/${enc(name)}/test?${orgQuery(orgOf(a, c))}`,
      post({
        event: a.event ?? a.sample,
        ...(a.recent === undefined ? {} : { recent: a.recent }),
        ...(a.version === undefined ? {} : { version: a.version }),
        ...(a.draft === undefined ? {} : { draft: a.draft }),
      }),
    );
  },
};
