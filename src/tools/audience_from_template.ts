import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences. */
export const tool: Tool = {
  name: "audience_from_template",
  access: "write",
  toolset: "audiences",
  op: "POST /audiences/templates/{templateId}",
  description:
    "Build an audience from a template with params (see list_audience_templates). Without save it only answers the definition, a sentence, warnings (an event the org has not sent) and the preview. With save: true and a name it creates the audience. A wrong parameter is a 400 naming params.<name>.",
  inputSchema: obj(
    {
      orgId: S.org,
      templateId: S.str,
      params: { type: "object" },
      name: S.str,
      description: { type: "string", maxLength: 500 },
      save: { type: "boolean" },
    },
    ["templateId"],
  ),
  run: (a, c) => {
    const { orgId: _o, templateId: _t, ...body } = a;
    return mgmt(
      c,
      `/audiences/templates/${enc(str(a, "templateId"))}?${orgQuery(orgOf(a, c))}`,
      post(body),
    );
  },
};
