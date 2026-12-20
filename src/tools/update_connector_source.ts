import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: connectors (IN-42, IN-44). */
export const tool: Tool = {
  name: "update_connector_source",
  access: "write",
  toolset: "config",
  op: "PATCH /connectors/{connector}/{sourceKey}",
  description:
    "Change a connector source's purposes, mapping and, for a signed-envelope source, its envelope settings " +
    "(PATCH /connectors/{connector}/{sourceKey}): inbound (type '<object>.<verb>' to {event, identify?, traits?, " +
    "interests?, preferences?}; a null value removes a rule; preferences:true with traits stores the answers whose keys name a " +
    "preference definition as stated preferences), unmapped ('drop' acknowledges and counts a type no rule takes, 'keep' " +
    "stores it as '<object>_<verb>'), trustPersonId (whether person.id is the shared person key and the account id; " +
    "changing it on a live source splits or joins profiles from the next event and answers a warning, history is not " +
    "rewritten) and consentBasis ('stored' or 'source_attested', approval-gated) and, for a support chat integration, reads (['panel'] " +
    "lets the source read a person's panel with its own secret; [] turns it off). Envelope settings on any other " +
    "connector answer 400 not_an_envelope_source.",
  inputSchema: obj(
    {
      orgId: S.org,
      connector: { type: "string", description: "Connector id, for example envelope or atlas" },
      sourceKey: { type: "string" },
      purposes: { type: "array", items: { type: "string" } },
      inbound: {
        type: "object",
        description: "Rules by '<object>.<verb>'; null removes one",
        additionalProperties: true,
      },
      unmapped: { type: "string", enum: ["drop", "keep"] },
      trustPersonId: { type: "boolean" },
      consentBasis: { type: "string", enum: ["stored", "source_attested"] },
      reads: {
        type: "array",
        maxItems: 1,
        items: { type: "string", enum: ["panel"] },
        description:
          "Support chat integrations only: ['panel'] lets the source read the panel; [] turns it off",
      },
    },
    ["connector", "sourceKey"],
  ),
  run: (a, c) => {
    const body: Record<string, unknown> = {};
    for (const k of ["purposes", "inbound", "unmapped", "trustPersonId", "consentBasis", "reads"])
      if (a[k] !== undefined) body[k] = a[k];
    return mgmt(
      c,
      `/connectors/${enc(str(a, "connector"))}/${enc(str(a, "sourceKey"))}?${orgQuery(orgOf(a, c))}`,
      { method: "PATCH", body: JSON.stringify({ orgId: orgOf(a, c), ...body }) },
    );
  },
};
