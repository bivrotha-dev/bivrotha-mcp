import { enc, listPages, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: transformations (IN-60). */
export const tool: Tool = {
  name: "transformation_failures",
  access: "read",
  toolset: "events",
  output: OUT.transformation_failures,
  description:
    "Events one transformation failed on, newest first (GET /transformations/{name}/failures): " +
    "each row has its id, eventId, eventName, the version that failed, the error and the attributes " +
    "the event had before the transformation (after the sensitivity scan), so a fix can be tried on " +
    "them with test_transformation and the events put back with replay_transformation_failures. " +
    "version, from and to (ISO 8601) narrow it. Kept 30 days.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", description: "The transformation's name" },
      version: { type: "integer", minimum: 1 },
      from: { type: "string", description: "Only failures at or after this time (ISO 8601)" },
      to: { type: "string", description: "Only failures before this time (ISO 8601)" },
      limit: { type: "integer" },
      cursor: S.str,
      all: S.all,
    },
    ["name"],
  ),
  run: (a, c) => {
    const q = orgQuery(orgOf(a, c), {
      version: a.version === undefined ? undefined : String(a.version),
      from: opt(a, "from"),
      to: opt(a, "to"),
      limit: a.limit === undefined ? undefined : String(a.limit),
      cursor: opt(a, "cursor"),
    });
    return listPages(c, `/transformations/${enc(str(a, "name"))}/failures`, q, a.all === true);
  },
};
