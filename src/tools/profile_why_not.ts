import { edge, obj, opt, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles and recommendations. */
export const tool: Tool = {
  name: "profile_why_not",
  access: "read",
  toolset: "people",
  op: "GET /v1/profiles/{subject}/why-not",
  edge: true,
  description:
    "Why a key has no value for one person (PF-100). key is <section>.<name>: interest.<node>, segment.<id or name>, trait.<key> (an aspect too), prediction.<model>, computed.<name> or preference.<key>; no globs. " +
    "Every reason that applies is listed, the primary first: consent (purpose not granted, not for this purpose, special-category value sent without explicit consent), held_out, disabled_aspect, quarantined (the events held back), type_rejected (a value that did not fit its type, with the rule and path), decayed (an interest or aspect that fell below its floor, with the time it did), below_threshold (an audience's rules with the person's actual values, or a model that is not trained or needs more events) and, when none applies, never_observed. " +
    "A key that is present answers present true and no reasons; use lookup_profile with explain for why it is there. Needs a secret key: the answer names held events.",
  inputSchema: obj(
    {
      subject: S.str,
      key: {
        type: "string",
        minLength: 3,
        maxLength: 256,
        description:
          "<section>.<name>, e.g. interest.private/brand/nike, segment.fashion fans, trait.travel.passport_country",
      },
      purpose: {
        ...S.str,
        description: "The purpose the profile would be read for (default personalization)",
      },
    },
    ["subject", "key"],
  ),
  run: (a, c) => {
    const q = new URLSearchParams({ key: String(a.key) });
    const purpose = opt(a, "purpose");
    if (purpose) q.set("purpose", purpose);
    return edge(c, `/v1/profiles/${encodeURIComponent(String(a.subject))}/why-not?${q}`);
  },
};
