import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "put_wearer",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/wearers",
  idempotent: true,
  description:
    'Set one wearer of a person (create or replace; the person\'s other wearers are not touched). A wearer is a named sub-profile with its own sizes, e.g. a child with {"footwear.size_kids": ["3Y"]}. relation self means the person; any other relation is someone else, so an event for that wearer never moves the person\'s own sizes. At most 20 wearers per person.',
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      wearer: { type: "string", description: "The wearer's id (a-z, 0-9, _, -; at most 32)" },
      label: { type: "string", maxLength: 64 },
      relation: { enum: ["self", "child", "partner", "parent", "friend", "pet", "other"] },
      sizes: {
        type: "object",
        description:
          'Aspect key -> sizes, e.g. footwear.size_kids -> ["3Y"]; at most 20 keys of 20 values',
        additionalProperties: { type: "array", items: S.str, maxItems: 20 },
      },
      halfLifeDays: {
        type: "integer",
        minimum: 7,
        maximum: 730,
        description: "How fast the sizes go stale; default 120 for a child, 365 otherwise",
      },
      propertyId: S.property,
    },
    ["subject", "wearer", "label", "relation"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/wearers?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        wearer: str(a, "wearer"),
        property: typeof a.propertyId === "string" ? a.propertyId : undefined,
      })}`,
      put({
        label: str(a, "label"),
        relation: str(a, "relation"),
        ...(a.sizes ? { sizes: a.sizes } : {}),
        ...(a.halfLifeDays ? { halfLifeDays: a.halfLifeDays } : {}),
      }),
    ),
};
