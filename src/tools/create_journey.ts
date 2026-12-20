import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (AJ-60). */
export const tool: Tool = {
  name: "create_journey",
  access: "write",
  toolset: "audiences",
  op: "POST /journeys",
  description:
    "Create a draft journey (POST /journeys). With template {key, destination, params?} (see " +
    "list_journey_templates) version 1 is published from the template in the same call, destination filled " +
    "into every send step; the journey stays a draft until you set it live. params gives the template's " +
    "parameters by name (a number or a string); a parameter whose default is a <placeholder>, such as the " +
    "audience of activation_day1_day3 and winback_60d, must be given. A 422 invalid_definition names an " +
    "unknown key (rule unknown_template), a wrong parameter, or the rule the definition breaks; nothing is " +
    "created then. Without template it creates an empty draft: publish a definition with the publish call " +
    "of the journeys API.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", minLength: 1, maxLength: 120 },
      template: {
        type: "object",
        properties: {
          key: { type: "string", description: "A key of list_journey_templates" },
          destination: {
            type: "string",
            description: "Destination id or catalog slug of every send",
          },
          params: { type: "object", description: "Template parameters by name" },
        },
        required: ["key", "destination"],
        additionalProperties: false,
      },
    },
    ["name"],
  ),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/journeys?${orgQuery(orgOf(a, c))}`, post({ ...body, orgId: orgOf(a, c) }));
  },
};
