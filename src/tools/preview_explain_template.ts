import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations: the sentences a person can be shown (MK-98). */
export const tool: Tool = {
  name: "preview_explain_template",
  access: "read",
  toolset: "people",
  op: "POST /explain-templates/preview",
  description:
    "Render one explanation code with sample values: the org's texts, or `template` (not saved) in " +
    "place of the code's text. params: verb (an event name such as item_saved), count, label, " +
    "title, window (month or recently), date. Answers {text, placeholders}; a template with a " +
    "placeholder the code does not allow is a 422 invalid_template.",
  inputSchema: obj(
    {
      orgId: S.org,
      code: { type: "string", description: "interest_events, pref_stated, rec.popular, ..." },
      locale: { type: "string" },
      template: {
        anyOf: [
          { type: "string", maxLength: 300 },
          {
            type: "object",
            properties: { one: { type: "string" }, other: { type: "string" } },
            required: ["other"],
          },
        ],
      },
      params: { type: "object" },
    },
    ["code"],
  ),
  run: (a, c) => {
    const { orgId: _org, ...body } = a;
    return mgmt(c, `/explain-templates/preview?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
