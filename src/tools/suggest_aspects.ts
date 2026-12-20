import { json, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "suggest_aspects",
  access: "read",
  toolset: "events",
  op: "POST /aspects/suggest",
  description:
    "Find the standard aspects for the fields an org sends (POST /aspects/suggest), so it keeps its " +
    "own field names. Give `fields` (up to 200 of {name, sampleValues?, description?, type?}) or " +
    "`event` (a registered event name: its schema's fields are used). Per field it answers up to " +
    "`limit` (1 to 10, default 3) candidates, best first: aspect, confidence (0 to 1), reason, " +
    "exact (the field is named like the aspect), valueMap (the field's values -> the aspect's enum " +
    "values, to pass to map_aspect) and unmappedValues. Deterministic: no model is called and " +
    "nothing is saved. Next step: map_aspect with the candidate the user agrees with.",
  inputSchema: obj({
    orgId: S.org,
    fields: {
      type: "array",
      minItems: 1,
      maxItems: 200,
      items: {
        type: "object",
        properties: {
          name: { type: "string", minLength: 1, maxLength: 200 },
          sampleValues: { type: "array", maxItems: 50 },
          description: { type: "string", maxLength: 500 },
          type: S.str,
        },
        required: ["name"],
      },
    },
    event: S.str,
    limit: { type: "integer", minimum: 1, maximum: 10 },
  }),
  run: (a, c) =>
    mgmt(c, `/aspects/suggest?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      ...json({
        ...(a.fields !== undefined ? { fields: a.fields } : {}),
        ...(opt(a, "event") ? { event: opt(a, "event") } : {}),
        ...(a.limit !== undefined ? { limit: a.limit } : {}),
      }),
    }),
};
