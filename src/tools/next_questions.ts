import { list, mgmt, obj, opt, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-119). */
export const tool: Tool = {
  name: "next_questions",
  access: "read",
  toolset: "people",
  op: "GET /profiles/next-questions",
  description:
    "The aspects worth asking one subject next, ranked by what the answer would add to the profile. Skips what is already known (a stated value, or an observed one above 0.5 confidence), what the person marked unknown, aspects switched off for the org and ones their consent does not allow. Each question has key, label, type, values (for an enum), score, unlocks (the aspects the answer helps most) and reason (unknown or low_confidence). consent is stored, assumed (from purposes) or missing; missing answers no questions. Write the answer with set_preferences: values {aspects: {<key>: <value>}}. domain, set (a completeness set) and exclude narrow it.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      domain: { ...strs, description: "Only aspects of these domains, e.g. apparel" },
      set: { ...S.str, description: "Only aspects of this completeness set" },
      exclude: {
        ...strs,
        description: "Aspect keys to leave out: the ones just asked (at most 100)",
      },
      limit: { type: "integer", minimum: 1, maximum: 20, description: "How many (default 3)" },
      purposes: {
        ...strs,
        description:
          "Consent purposes to assume when the person has no consent answer on file, e.g. personalization_site",
      },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/next-questions?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
        domain: list(a, "domain"),
        set: opt(a, "set"),
        exclude: list(a, "exclude"),
        limit: num(a, "limit"),
        purposes: list(a, "purposes"),
      })}`,
    ),
};
