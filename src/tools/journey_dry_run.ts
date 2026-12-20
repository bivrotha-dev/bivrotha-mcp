import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: audiences and journeys (DX-75). */
export const tool: Tool = {
  name: "journey_dry_run",
  access: "read",
  toolset: "audiences",
  op: "POST /journeys/{id}/dry-run",
  description:
    "Walk one subject through a journey and see every step it would take, with the consent and " +
    "frequency rules applied (POST /journeys/{id}/dry-run); sends nothing and stores nothing. " +
    "Without definition the latest published version is walked; pass definition to try a draft. " +
    "subject is {ref?, purposes?, segments?, features?, events?: [{name, atSecs, attributes}], " +
    "withdrawn?}: ref loads the person's current consent, events simulate what they do after " +
    "entry. horizonSecs bounds the simulated time (up to 366 days).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      definition: { type: "object", description: "A draft definition; omit for the published one" },
      subject: { type: "object" },
      horizonSecs: { type: "integer", minimum: 1 },
    },
    ["id", "subject"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, ...body } = a;
    return mgmt(
      c,
      `/journeys/${enc(str(a, "id"))}/dry-run?${orgQuery(orgOf(a, c))}`,
      post({ ...body, orgId: orgOf(a, c) }),
    );
  },
};
