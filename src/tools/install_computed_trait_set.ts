import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: profiles (MK-92). */
export const tool: Tool = {
  name: "install_computed_trait_set",
  access: "write",
  toolset: "people",
  op: "POST /computed-traits/sets/{name}",
  description:
    "Install a set of computed traits into the org (POST /computed-traits/sets/{name}): listing_priors or conversation_signals. Every trait is written under the set's prefix (for example listing_priors_categories) and every profile then returns them under `computed`; read just the set with lookup_profile with `set`=<name>. version defaults to the newest; merge keeps traits the org already has (an edited window stays), without it the set's definitions replace them. Answers installed, kept and missingEvents (events the set reads that the org has no schema or events for yet; install them with install_vocabulary). An unknown name is 404 unknown_set.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      version: { type: "integer", minimum: 1 },
      merge: { type: "boolean" },
    },
    ["name"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/computed-traits/sets/${encodeURIComponent(String(a.name))}?${orgQuery(orgOf(a, c), {
        version: a.version === undefined ? undefined : String(a.version),
        merge: a.merge === undefined ? undefined : String(a.merge),
      })}`,
      { method: "POST" },
    ),
};
