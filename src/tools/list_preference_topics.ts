import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: preferences (MK-89). */
export const tool: Tool = {
  name: "list_preference_topics",
  access: "read",
  toolset: "people",
  op: "GET /preferences/topics",
  description:
    "The topics the preference centre offers: key, label, per-channel defaults for someone with no stated choice, and whether the topic is required (transactional).",
  inputSchema: obj({ orgId: S.org }, []),
  run: (a, c) => mgmt(c, `/preferences/topics?${orgQuery(orgOf(a, c), {})}`),
};
