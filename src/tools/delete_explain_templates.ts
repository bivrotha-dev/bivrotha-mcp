import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations: the sentences a person can be shown (MK-98). */
export const tool: Tool = {
  name: "delete_explain_templates",
  access: "write",
  toolset: "people",
  op: "DELETE /explain-templates",
  preview: (a) =>
    `remove the org's own explanation texts of ${String(a.locale ?? "en")}${a.code ? ` for ${String(a.code)}` : ""}; the shipped texts apply again`,
  description:
    "Remove the org's own explanation sentences of one locale, or of one `code`; the shipped " +
    "sentences apply again within a minute. Answers {locale, removed}.",
  inputSchema: obj({
    orgId: S.org,
    locale: { type: "string", enum: ["en", "es", "fr", "de", "it", "pt", "nl", "ja"] },
    code: { type: "string", description: "Only this code, e.g. interest_events or rec.popular" },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/explain-templates?${orgQuery(orgOf(a, c), { locale: opt(a, "locale"), code: opt(a, "code") })}`,
      { method: "DELETE" },
    ),
};
