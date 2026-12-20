import { groupEdge, storePath } from "./_group.ts";
import { enc, obj, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group mode: one person's relationship with the store. */
export const tool: Tool = {
  name: "get_customer_relationship",
  op: "GET /v1/groups/{group}/subjects/{subject}",
  access: "read",
  toolset: "people",
  group: true,
  groupOnly: true,
  groupScope: "group:relationship",
  description:
    "One customer's relationship with this store (GET /v1/groups/{group}/subjects/{subject}), built only from events that name the store: items seen, offers, orders, spend, returns, messages, the store's own audiences they are in and the traits the store wrote about them, as far as the organisation's policy allows. A person without the read's purpose answers known true with access.allowed false; a person with no events at the store answers known false. Needs the scope group:relationship.",
  inputSchema: obj(
    {
      subject: S.str,
      purpose: { type: "string", description: "The consent the read needs (default analytics)" },
    },
    ["subject"],
  ),
  run: (a, c) =>
    groupEdge(
      c,
      storePath(c, `/subjects/${enc(str(a, "subject"))}`) +
        (typeof a.purpose === "string" ? `?purpose=${enc(a.purpose)}` : ""),
    ),
};
