import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: keys. */
export const tool: Tool = {
  name: "update_key",
  access: "write",
  toolset: "keys",
  op: "PATCH /keys/{id}",
  description:
    "Change a server key without rotating it: switch test mode on or off (testMode: a key in test mode " +
    "marks every call made with it as a test call; events are kept out of profiles, destinations, " +
    "billing and the network), or edit its name. The secret does not change.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      testMode: {
        type: "boolean",
        description: "true: every call with this key is a test call; false: back to live",
      },
      name: S.str,
      description: S.str,
    },
    ["id"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, ...body } = a;
    return mgmt(c, `/keys/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json(body),
    });
  },
};
