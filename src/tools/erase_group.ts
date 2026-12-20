import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: data subject requests. MK-13. */
export const tool: Tool = {
  name: "erase_group",
  access: "sensitive",
  toolset: "people",
  op: "POST /dsr",
  openWorld: true,
  destructive: true,
  preview: (a) =>
    a.subject
      ? `Erase ${String(a.subject)} from group "${String(a.group)}": their events, traits and audience history at that group go; their profile and other groups stay.`
      : `Erase group "${String(a.group)}": its events, traits, audience memberships, preferences, journeys, scores and the group itself. Org-wide history changes. It cannot be undone.`,
  description:
    "Erase the data attributed to one group (a store, a seller) by filing a delete data subject request with a group " +
    "(POST /dsr {kind: delete, group}). With `subject` only that person's data in that group goes; their " +
    "org-wide profile, identity, consent and other groups stay. The group's events leave org-wide analytics and " +
    "the affected people's interests are recomputed from what remains. A large group runs as a long job; read " +
    "it with get_dsr: the completed request carries signed evidence naming the group. Needs the user's " +
    "confirmation (confirmationToken). It cannot be undone. Export first with export_group if the seller " +
    "wants a copy.",
  inputSchema: obj(
    {
      orgId: S.org,
      group: S.str,
      subject: { type: "string", description: "Erase only this person, in this group" },
      confirm: S.confirm,
    },
    ["group"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/dsr?${orgQuery(orgOf(a, c))}`,
      post({
        orgId: orgOf(a, c),
        kind: "delete",
        group: str(a, "group"),
        ...(typeof a.subject === "string" && a.subject ? { subject: a.subject } : {}),
      }),
    ),
};
