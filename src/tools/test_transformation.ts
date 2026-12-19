import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events (DX-75). */
export const tool: Tool = {
  name: "test_transformation",
  access: "read",
  toolset: "events",
  op: "POST /transformations/{id}/test",
  description:
    "Run a transformation on a sample event and see the before and after (POST " +
    "/transformations/{id}/test); nothing is stored and nothing is sent. id is the " +
    "transformation's name. sample is the event: {name, attributes, meta?: {propertyId, source, " +
    "connector, purposes, context, occurredAt}}. The answer says whether the event would be " +
    "dropped on purpose and which transformations run with it. version tests an older stored " +
    "version; draft tries an unsaved transformation ({kind: dsl|js, spec, source, eventName}).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.str, description: "The transformation's name" },
      sample: {
        type: "object",
        properties: {
          name: S.str,
          attributes: { type: "object" },
          meta: { type: "object" },
        },
        required: ["name", "attributes"],
      },
      version: { type: "integer", minimum: 1 },
      draft: { type: "object" },
    },
    ["id", "sample"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/transformations/${enc(str(a, "id"))}/test?${orgQuery(orgOf(a, c))}`,
      post({
        event: a.sample,
        ...(a.version === undefined ? {} : { version: a.version }),
        ...(a.draft === undefined ? {} : { draft: a.draft }),
      }),
    ),
};
