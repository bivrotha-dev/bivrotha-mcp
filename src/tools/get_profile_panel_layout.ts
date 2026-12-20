import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-16). */
export const tool: Tool = {
  name: "get_profile_panel_layout",
  access: "read",
  toolset: "people",
  op: "GET /profiles/panel/layout",
  description:
    "The org's saved support panel layout: include, traits and top. Used by get_profile_panel and GET /profiles/panel when a call names none of its own.",
  inputSchema: obj({ orgId: S.org }, []),
  run: (a, c) => mgmt(c, `/profiles/panel/layout?${orgQuery(orgOf(a, c))}`),
};
