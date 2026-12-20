import { list, mgmt, obj, opt, orgOf, orgQuery, post, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** The sections a batch of up to 1,000 subjects may ask for (the batch route's `narrowSections`, PF-113). */
const NARROW = ["segments", "predictions", "computed", "preferences", "consent", "state"];

/** Group: profiles (PF-118, PF-113, PF-6). */
export const tool: Tool = {
  name: "lookup_profiles",
  access: "read",
  toolset: "people",
  op: "POST /profiles/lookup",
  description:
    "Several profiles at once (POST /profiles/lookup): the same documents as lookup_profile, in the order asked. " +
    "The body is {subjects, purpose, include, keys, explain}; a subject that cannot be read answers {subject, error, message} in its place. At most 100 subjects per call; up to 1,000 when include names only " +
    `${NARROW.join(", ")}; at most 25 with explain (it reads more per subject). A call takes one request-unit of the rate limit per 100 subjects. ` +
    "For profiles as they were at a past time use lookup_profiles_at; for every profile, export_profiles.",
  inputSchema: obj(
    {
      orgId: S.org,
      subjects: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        maxItems: 1000,
        description:
          "Account ids, anonymous ids or any other id of each person. 100 at most, 1,000 when include is only " +
          `${NARROW.join(", ")}, 25 with explain.`,
      },
      purpose: S.str,
      include: {
        ...strs,
        description:
          "Sections to return, as in lookup_profile (traits, preferences, interests, segments, predictions, flags, consent, activity, identities, computed, groups, behavior, milestones, automation, aspects, affinities, state, freshness, completeness, follows, risk_flags, relations, referral). Default: every default section.",
      },
      keys: {
        ...strs,
        description:
          "<section>[.<pattern>] globs, e.g. interest.private/brand/*, trait.apparel.*",
      },
      explain: { type: "boolean", description: "Add why each value is there; 25 subjects at most" },
      property: S.property,
    },
    ["subjects"],
  ),
  run: (a, c) => {
    const subjects = Array.isArray(a.subjects) ? (a.subjects as unknown[]) : [];
    if (subjects.length === 0) throw new Error("subjects must name at least one subject");
    const include = Array.isArray(a.include) ? (a.include as string[]) : [];
    const narrow = include.length > 0 && include.every((s) => NARROW.includes(s));
    const cap = a.explain === true ? 25 : narrow ? 1000 : 100;
    if (subjects.length > cap)
      throw new Error(
        `${subjects.length} subjects is over the limit of ${cap} for this call: ` +
          (a.explain === true
            ? "explain allows 25"
            : `100 subjects, or 1,000 when include is only ${NARROW.join(", ")}`) +
          ". Split the list.",
      );
    return mgmt(
      c,
      `/profiles/lookup?${orgQuery(orgOf(a, c), { property: opt(a, "property") ?? c.propertyId })}`,
      post({
        subjects,
        ...(opt(a, "purpose") ? { purpose: a.purpose } : {}),
        ...(list(a, "include") ? { include: list(a, "include") } : {}),
        ...(list(a, "keys") ? { keys: list(a, "keys") } : {}),
        ...(a.explain === true ? { explain: true } : {}),
      }),
    );
  },
};
