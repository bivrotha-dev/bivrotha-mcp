import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const LOCALE = {
  type: "string",
  enum: ["en", "es", "fr", "de", "it", "pt", "nl", "ja"],
  description: "Default en",
};

/** Group: profiles and recommendations: the sentences a person can be shown (MK-98). */
export const tool: Tool = {
  name: "get_explain_templates",
  access: "read",
  toolset: "people",
  op: "GET /explain-templates",
  description:
    "The sentences shown to a person for explain=display profile reads and for the reason text of " +
    "recommendations, in one locale: per code the placeholders it allows, the shipped text, the " +
    "org's own text (null when it has none) and the text in force. Codes beginning rec. word " +
    "recommendation reasons.",
  inputSchema: obj({ orgId: S.org, locale: LOCALE }),
  run: (a, c) =>
    mgmt(c, `/explain-templates?${orgQuery(orgOf(a, c), { locale: opt(a, "locale") })}`),
};
