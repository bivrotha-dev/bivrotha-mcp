import { groupEdge, groupPath } from "./_group.ts";
import { enc, obj, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles. */
export const tool: Tool = {
  name: "get_group_subject",
  access: "read",
  toolset: "people",
  op: "GET /v1/groups/{group}/subjects/{subject}",
  edge: true,
  description:
    "One person's relationship with one group (GET /v1/groups/{group}/subjects/{subject}), built only from events that name the group: items seen, offers, orders, spend, returns, messages, audiences the group owns that include them, and the traits the group wrote about them. A person without the read's purpose answers known true with access.allowed false; a person with no events at the group answers known false. With BIVROTHA_GROUP_TOKEN set the organisation's policy limits the fields.",
  inputSchema: obj(
    {
      group: S.str,
      subject: S.str,
      purpose: { type: "string", description: "The consent the read needs (default analytics)" },
    },
    ["group", "subject"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      groupPath(str(a, "group"), `/subjects/${enc(str(a, "subject"))}`) +
        (typeof a.purpose === "string" ? `?purpose=${enc(a.purpose)}` : ""),
    ),
};
