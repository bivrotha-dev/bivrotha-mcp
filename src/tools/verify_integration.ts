import { enc, json, mgmt, obj, orgOf, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: integrations (docs/integrations): the conformance ping of a signed-envelope sender. */
export const tool: Tool = {
  name: "verify_integration",
  access: "write",
  toolset: "events",
  op: "POST /integrations/{id}/verify",
  preview: (a) =>
    `Run the conformance check for integration ${String(a.id)}${a.sourceKey ? ` (source ${String(a.sourceKey)})` : ""}: a passing ping stamps the source as verified.`,
  description:
    "The conformance ping for an integration that posts signed envelopes: the envelope to sign with the source's signing secret and post to its ingest URL, and whether a ping has already passed (verified, verifiedAt). Needs the user's confirmation (confirm: true).",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { type: "string", description: "Integration id, e.g. formflow." },
      sourceKey: {
        type: "string",
        description: "The connected source to check (default: the only one).",
      },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/integrations/${enc(str(a, "id"))}/verify`, {
      method: "POST",
      ...json({
        orgId: orgOf(a, c),
        ...(typeof a.sourceKey === "string" && a.sourceKey ? { sourceKey: a.sourceKey } : {}),
      }),
    }),
};
