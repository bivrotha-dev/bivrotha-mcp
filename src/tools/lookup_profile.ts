import { list, mgmt, obj, opt, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "lookup_profile",
  access: "read",
  description:
    "Everything known about one subject (account id or anonymous id) in an org: traits, interests, segments, scores, groups. " +
    "Narrow it with include (sections) and keys (globs); interests are the 50 strongest unless interestsLimit says more, " +
    "and `truncated` says when a list was cut. With at (an RFC 3339 time) it is the profile as it was then: traits, audiences, scores, " +
    "preferences, consent, interests and activity as of that time, inside the org's event retention window; flags, identities and " +
    "groups are left out and the answer carries `at`, `asOf` and `historical`. Use consent_status for consent.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      purpose: S.str,
      include: {
        ...strs,
        items: {
          type: "string",
          enum: [
            "traits",
            "preferences",
            "interests",
            "segments",
            "predictions",
            "flags",
            "consent",
            "activity",
            "identities",
            "computed",
            "groups",
          ],
        },
        description:
          "Sections to return; default all. An unknown name is a 400 that lists the valid ones.",
      },
      keys: {
        ...strs,
        description:
          "<section>[.<pattern>] globs split at the first dot, * matches any run; e.g. interest.private/brand/*, trait.apparel.*",
      },
      explain: { type: "boolean", description: "Add why each value is there (PRO-4)" },
      at: {
        type: "string",
        description:
          "RFC 3339 time: read the profile as it was then (not in the future, inside the retention window). Cannot be combined with explain.",
      },
      interestsLimit: {
        type: "integer",
        minimum: 1,
        maximum: 500,
        description: "At most this many interests (default 50)",
      },
      interestsMinScore: {
        type: "number",
        minimum: 0,
        maximum: 1,
        description: "Only interests scoring at least this",
      },
      interestsPrefix: {
        ...strs,
        description:
          "Only interests whose node starts with one of these (at most 10), e.g. private/brand/",
      },
      lastEventsLimit: {
        type: "integer",
        minimum: 0,
        maximum: 50,
        description: "How many recent events (default 10)",
      },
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
        at: opt(a, "at"),
        "interests.limit": num(a, "interestsLimit"),
        "interests.minScore": num(a, "interestsMinScore"),
        "interests.prefix": list(a, "interestsPrefix"),
        "lastEvents.limit": num(a, "lastEventsLimit"),
      })}`,
    ),
};
