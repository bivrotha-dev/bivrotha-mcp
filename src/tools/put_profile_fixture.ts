import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-123). Development properties only. */
export const tool: Tool = {
  name: "put_profile_fixture",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/fixtures",
  idempotent: true,
  preview: (a) => `store a test profile for ${String(a.subject)} on property ${String(a.property)}`,
  description:
    "DEV PROPERTIES ONLY. Store a whole test profile for a subject (PUT /profiles/fixtures): reads of that subject " +
    "answer from it with `fixture: true`, and no events are needed. `profile` starts from a `preset` " +
    "(cold, buyer, seller, buyer_and_seller, heavy) and may set traits, aspects, affinities, interests, " +
    "preferences, segments, predictions, computed, state, consent, activity, identities, groups; times " +
    "take RFC 3339, `now` or `-3d`. A second call for the subject replaces the first. 2,000 per property, " +
    "1 MB each. A production property answers 409 fixtures_non_production; a rule broken answers " +
    "422 invalid_profile_fixture with `fields`.",
  inputSchema: obj(
    {
      orgId: S.org,
      property: S.property,
      subject: {
        type: "string",
        minLength: 1,
        maxLength: 256,
        description: "e.g. account:test_buyer_1",
      },
      profile: {
        type: "object",
        description: "The profile document; `preset` names the starting point.",
        properties: {
          preset: {
            type: "string",
            enum: ["cold", "buyer", "seller", "buyer_and_seller", "heavy"],
          },
        },
        additionalProperties: true,
      },
    },
    ["property", "subject", "profile"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/fixtures?${orgQuery(orgOf(a, c), { property: str(a, "property") })}`,
      put({ subject: str(a, "subject"), profile: a.profile ?? {} }),
    ),
};
