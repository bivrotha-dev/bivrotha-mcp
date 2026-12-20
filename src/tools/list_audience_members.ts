import { enc, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "list_audience_members",
  access: "read",
  toolset: "audiences",
  op: "GET /audiences/{id}/members",
  description:
    'The members of an audience, paged (purpose filters by consent; needs data.export), or with subject whether one subject is a member and since when. An audience evaluated per group (definition.parameter "group") has one membership per group: pass group, or the call is refused with 422 group_required (400 not_parameterised for an audience that has no groups).',
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", format: "uuid" },
      group: {
        type: "string",
        minLength: 1,
        maxLength: 128,
        description: "The group of a parameterised audience",
      },
      subject: { type: "string", description: "Check this one subject instead of listing" },
      purpose: S.str,
      limit: { type: "integer", minimum: 1, maximum: 1000 },
      cursor: S.str,
    },
    ["id"],
  ),
  run: (a, c) => {
    const id = enc(String(a.id));
    const group = opt(a, "group");
    const subject = opt(a, "subject");
    if (subject)
      return mgmt(
        c,
        `/audiences/${id}/members/${enc(subject)}?${orgQuery(orgOf(a, c), { group })}`,
      );
    return mgmt(
      c,
      `/audiences/${id}/members?${orgQuery(orgOf(a, c), {
        group,
        purpose: opt(a, "purpose"),
        limit: a.limit === undefined ? undefined : String(a.limit),
        cursor: opt(a, "cursor"),
      })}`,
    );
  },
};
