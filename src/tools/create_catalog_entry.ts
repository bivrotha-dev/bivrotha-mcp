import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: connectors (IN-42). */
export const tool: Tool = {
  name: "create_catalog_entry",
  access: "write",
  toolset: "config",
  op: "POST /integrations/catalog",
  description:
    "Define a signed-envelope integration the built-in catalog does not list (POST /integrations/catalog): an id " +
    "(lower-case, may not equal a built-in integration), a name, a category and inbound, the types it sends keyed " +
    "'<object>.<verb>' to {event, identify?, traits?, interests?} (at most 200). Connect it afterwards with " +
    "POST /integrations {integration: <id>}; its source runs on the 'envelope' connector and is listed with " +
    "private: true. Only organization admins with destinations.manage can create one.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: {
        type: "string",
        description: "Lower-case id, 2 to 32 characters, for example acme_forms",
      },
      name: { type: "string" },
      category: { type: "string" },
      inbound: {
        type: "object",
        additionalProperties: true,
        description: "Rules by '<object>.<verb>'",
      },
    },
    ["id", "name", "category", "inbound"],
  ),
  run: (a, c) =>
    mgmt(c, `/integrations/catalog?${orgQuery(orgOf(a, c))}`, {
      method: "POST",
      body: JSON.stringify({
        orgId: orgOf(a, c),
        id: str(a, "id"),
        name: str(a, "name"),
        category: str(a, "category"),
        inbound: a.inbound ?? {},
      }),
    }),
};
