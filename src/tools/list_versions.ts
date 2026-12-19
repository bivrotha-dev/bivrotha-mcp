import { enc, listPages, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: configuration history (OP-28). */
export const tool: Tool = {
  name: "list_versions",
  access: "read",
  toolset: "config",
  output: OUT.list_versions,
  description:
    "Version history of one configurable resource, newest first (GET /versions/{kind}/{id}): " +
    "for each version who changed it, when, the request id, which top-level fields changed and " +
    "whether it is a revert (revertedTo). With version: that version's full value, and with " +
    "diffAgainst the fields that changed since another version. kind is flags, audiences, " +
    "destinations, consent, eventPolicy, sdkConfig, memberPolicy, recommendationSlots, " +
    "computedTraits, connectors, handoff, journeys, schemas, identityRules or transformations; " +
    "id is the resource's config-as-code key (a flag is `<propertyId>/<key>`, the per-property " +
    "documents their property id, identity rules `default`, the others their name). Version 1 is " +
    "the state before the first recorded edit. Use revert_version to put one back.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: S.str,
      id: S.str,
      version: { type: "integer", minimum: 1 },
      diffAgainst: { type: "integer", minimum: 1 },
      cursor: S.str,
      limit: { type: "integer" },
      all: S.all,
    },
    ["kind", "id"],
  ),
  run: (a, c) => {
    const path = `/versions/${enc(str(a, "kind"))}/${enc(str(a, "id"))}`;
    if (a.version !== undefined)
      return listPages(
        c,
        `${path}/${Number(a.version)}`,
        orgQuery(orgOf(a, c), {
          diff: a.diffAgainst === undefined ? undefined : String(a.diffAgainst),
        }),
        false,
      );
    return listPages(
      c,
      path,
      orgQuery(orgOf(a, c), {
        cursor: opt(a, "cursor"),
        limit: a.limit === undefined ? undefined : String(a.limit),
      }),
      a.all === true,
    );
  },
};
