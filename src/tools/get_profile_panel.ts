import { list, mgmt, obj, opt, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (PF-16). */
export const tool: Tool = {
  name: "get_profile_panel",
  access: "read",
  toolset: "people",
  op: "GET /profiles/panel",
  description:
    "The support panel of a subject: plan, top interests, last actions, scores, audiences. include (computed, preferences, groups), traits (up to 20 keys) and top (1 to 20 rows) cut it; with none of them the org's saved layout applies (get_profile_panel_layout).",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: S.str,
      propertyId: S.property,
      include: { ...strs, items: { type: "string", enum: ["computed", "preferences", "groups"] } },
      traits: { ...strs, maxItems: 20 },
      top: { type: "integer", minimum: 1, maximum: 20 },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/profiles/panel?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        property: opt(a, "propertyId") ?? c.propertyId,
        include: list(a, "include"),
        traits: list(a, "traits"),
        top: typeof a.top === "number" ? String(a.top) : undefined,
      })}`,
    ),
};
