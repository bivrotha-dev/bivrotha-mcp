import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations: the sentences a person can be shown (MK-98). */
export const tool: Tool = {
  name: "set_explain_templates",
  access: "write",
  toolset: "people",
  op: "PUT /explain-templates",
  preview: (a) =>
    `set the org's explanation text for ${Object.keys((a.templates as object) ?? {}).join(", ")} in ${String(a.locale ?? "en")}`,
  description:
    "Set (or with null remove) the org's own sentence for codes of one locale: " +
    '{templates: {interest_events: "You {verb} {count} {label} pieces."}}. A text is at most 300 ' +
    "characters and may use only the placeholders its code allows (get_explain_templates lists " +
    "them): another one, for example {owner}, answers 422 invalid_template. A code that names a " +
    "count also takes {one, other}. The change shows on reads within a minute. Answers the " +
    "templates as get_explain_templates does.",
  inputSchema: obj(
    {
      orgId: S.org,
      locale: { type: "string", enum: ["en", "es", "fr", "de", "it", "pt", "nl", "ja"] },
      templates: {
        type: "object",
        description: "code -> text, {one, other} for a code that names a count, or null to remove",
        additionalProperties: {
          anyOf: [
            { type: "string", maxLength: 300 },
            { type: "null" },
            {
              type: "object",
              properties: {
                one: { type: "string", maxLength: 300 },
                other: { type: "string", maxLength: 300 },
              },
              required: ["other"],
              additionalProperties: false,
            },
          ],
        },
      },
    },
    ["templates"],
  ),
  run: (a, c) => {
    const body: Record<string, unknown> = { templates: a.templates };
    if (a.locale !== undefined) body.locale = a.locale;
    return mgmt(c, `/explain-templates?${orgQuery(orgOf(a, c))}`, put(body));
  },
};
