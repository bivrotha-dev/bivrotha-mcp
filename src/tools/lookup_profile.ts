import { list, mgmt, obj, opt, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "lookup_profile",
  access: "read",
  description:
    "Everything known about one subject (account id or anonymous id) in an org: traits, interests, segments, scores. Use consent_status for consent.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      purpose: S.str,
      include: { ...strs, description: "Sections only, e.g. features, preferences, audiences" },
      keys: { ...strs, description: "Globs over <section>.<key>, e.g. interest.fashion/*, trait.plan" },
      explain: { type: "boolean", description: "Add why each value is there (PRO-4)" },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        purpose: opt(a, "purpose"),
        include: list(a, "include"),
        keys: list(a, "keys"),
        explain: a.explain === true ? "1" : undefined,
      })}`,
    ),
};
