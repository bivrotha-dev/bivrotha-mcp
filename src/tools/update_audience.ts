import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "update_audience",
  access: "write",
  toolset: "audiences",
  op: "PATCH /audiences/{id}",
  description:
    "Change some fields of an audience: send only what changes (name, description, definition, purpose, k floor, dwell time enterAfterSecs, exit grace exitGraceSecs, webhook payload webhook, note); a rename keeps the definition and a call without a definition never re-evaluates anybody (a static list has no definition). Every save is a version (list_audience_versions). Windows are in days or exact seconds (window_secs, within_secs); see create_audience (it lists the valid preference keys; an unknown one is a 422). A changed definition is applied to everyone within seconds and announces the people it moves unless emit is none (a person whose own live event arrives just before the new definition loads can still be announced). Call with dryRun: true first: the answer carries wouldEnter, wouldExit, size and sizeAfter (null under the k floor).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", format: "uuid" },
      name: S.str,
      description: { type: "string", maxLength: 500 },
      note: { type: "string", maxLength: 500, description: "Kept with the new version." },
      definition: {
        type: "object",
        description: "Not for a static list (a list has no definition)",
      },
      webhook: {
        type: "object",
        description:
          "What the audience_entered / audience_exited webhooks carry: features ('all', 'none' or an array of feature keys), traits (up to 50 trait paths put in profile.traits; only values the audience's purpose may read are sent) and event (whether the event that caused the change is included, default true).",
        properties: {
          features: {
            anyOf: [
              { enum: ["all", "none"] },
              { type: "array", items: { type: "string" }, maxItems: 50 },
            ],
          },
          traits: { type: "array", items: { type: "string" }, maxItems: 50 },
          event: { type: "boolean" },
        },
        additionalProperties: false,
      },
      purpose: S.str,
      kMin: { type: "integer", minimum: 1 },
      unit: { enum: ["person", "group"] },
      groupKind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      groupId: {
        type: "string",
        minLength: 1,
        maxLength: 256,
        description:
          "The group that owns the audience (person audiences only): its rules read that group's events and relationship traits, never data about the whole org.",
      },
      activationRole: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
      enterAfterSecs: {
        type: "integer",
        minimum: 0,
        maximum: 604800,
        description:
          "Seconds a person must match before entering (0 = at once). Someone who stops matching sooner never enters and no audience_entered is sent. Delivery is within about 15 s of the time.",
      },
      exitGraceSecs: {
        type: "integer",
        minimum: 0,
        maximum: 604800,
        description:
          "Seconds a person must stop matching before leaving (0 = at once). Someone who matches again sooner never leaves and no audience_exited is sent.",
      },
      emit: {
        type: "string",
        enum: ["all", "none"],
        description:
          "Whether the people a new or changed definition moves are announced (audience_entered / audience_exited, destinations, journeys). Default all; none applies the change to everyone silently.",
      },
    },
    ["id"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, ...body } = a;
    return mgmt(c, `/audiences/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json(body),
    });
  },
};
