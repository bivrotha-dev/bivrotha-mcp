import { mgmt, obj, opt, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "aspect_question",
  access: "read",
  toolset: "events",
  op: "GET /aspects/questions",
  description:
    "The questions that ask for up to 50 aspects (GET /aspects/questions, public): for each key the " +
    "question text, help, input (checkbox, select, multiselect, number, date, datetime, text), " +
    "options with labels, unit, min, max, step, whether it is declarable (a compound type or an " +
    "aspect that is never declared is not), the consent it needs (purposes, requiresConsent, " +
    "explicit) and how to write the answer (`trait({ <key>: <value> })` stores it as stated). Use it " +
    "to generate a form on the host site. locale picks the wording (e.g. fr); one without wording " +
    "answers in en and says so in requestedLocale. Unknown keys answer 404 naming them.",
  inputSchema: obj(
    {
      keys: { ...strs, minItems: 1, maxItems: 50, description: "Aspect keys (aliases resolve)" },
      locale: { type: "string", description: "e.g. en, fr, pt-BR; default en" },
      orgId: S.org,
    },
    ["keys"],
  ),
  run: (a, c) => {
    const keys = Array.isArray(a.keys) ? (a.keys as unknown[]).map(String) : [];
    if (!keys.length || keys.length > 50) throw new Error("keys is 1 to 50 aspect keys");
    const q = new URLSearchParams({ keys: keys.join(",") });
    const locale = opt(a, "locale");
    if (locale) q.set("locale", locale);
    return mgmt(c, `/aspects/questions?${q}`);
  },
};
