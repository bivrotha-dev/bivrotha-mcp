import { mgmt, obj, orgOf, orgQuery, put, S, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-16). */
export const tool: Tool = {
  name: "set_profile_panel_layout",
  access: "write",
  toolset: "people",
  op: "PUT /profiles/panel/layout",
  idempotent: true,
  description:
    "Replace the org's saved support panel layout (what GET /profiles/panel answers when a call names no include, traits or top): include (computed, preferences, groups), traits (up to 20 keys, shown in this order) and top (1 to 20 rows, default 5). Needs org.manage; a layout managed by code answers 409 managed_by_code. Read it first with get_profile_panel_layout.",
  inputSchema: obj(
    {
      orgId: S.org,
      include: { ...strs, items: { type: "string", enum: ["computed", "preferences", "groups"] } },
      traits: { ...strs, maxItems: 20 },
      top: { type: "integer", minimum: 1, maximum: 20 },
    },
    [],
  ),
  run: (a, c) => {
    const orgId = orgOf(a, c);
    return mgmt(
      c,
      `/profiles/panel/layout?${orgQuery(orgId)}`,
      put({ orgId, include: a.include ?? [], traits: a.traits ?? [], top: a.top ?? 5 }),
    );
  },
};
