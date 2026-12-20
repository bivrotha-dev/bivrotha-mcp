import { list, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import { num } from "./_profile_read.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-118). */
export const tool: Tool = {
  name: "list_profile_changes",
  access: "read",
  toolset: "people",
  op: "GET /profiles/changes",
  description:
    "The profile change feed through the management API (GET /profiles/changes), so it needs no edge key (profile_changes is the same feed through the edge). " +
    "Rows say what changed on a profile: audiences entered or left, interests crossed, scores moved, preferences changed, traits changed, consent changed, identities merged or split. " +
    "Pass the returned `next` as `after` to continue; `kinds` keeps only those kinds (a name that is no change kind is a 400 that lists the kinds); `subject` limits it to one person. " +
    "names=legacy returns the deprecated segment_entered and segment_exited names.",
  inputSchema: obj({
    orgId: S.org,
    after: { type: "string", description: "The `next` of the previous page" },
    subject: { type: "string", description: "Only the changes of this person" },
    kinds: {
      type: "array",
      items: { type: "string" },
      maxItems: 20,
      description:
        'Only these change kinds, e.g. ["consent_changed"] or ["state_changed", "computed_crossed"]',
    },
    limit: { type: "integer", minimum: 1, maximum: 1000 },
    names: { type: "string", enum: ["legacy"] },
  }),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/changes?${orgQuery(orgOf(a, c), {
        after: opt(a, "after"),
        subject: opt(a, "subject"),
        kinds: list(a, "kinds"),
        limit: num(a, "limit"),
        names: opt(a, "names"),
      })}`,
    ),
};
