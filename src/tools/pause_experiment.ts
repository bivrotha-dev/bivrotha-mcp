import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags and experiments (AJ-83). */
export const tool: Tool = {
  name: "pause_experiment",
  access: "sensitive",
  toolset: "analytics",
  op: "POST /experiments/{id}/pause",
  preview: (a) =>
    `Pause experiment ${String(a.id)}: its flag is switched off and nobody is exposed until it is resumed.`,
  description:
    "Pause a running experiment (POST /experiments/{id}/pause): its flag is switched off, so " +
    "everyone gets the default variant and no exposure is sent. Metric events during the pause " +
    "are not counted. The experiment keeps its flag. Needs the user's confirmation " +
    "(confirmationToken); a prod property also needs it as the environment confirmation.",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(
      c,
      `/experiments/${enc(str(a, "id"))}/pause?${orgQuery(orgOf(a, c))}`,
      { method: "POST" },
      a.confirm === true ? { "x-confirm-environment": "prod" } : {},
    ),
};
