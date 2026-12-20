import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags and experiments (DX-75). */
export const tool: Tool = {
  name: "start_experiment",
  access: "sensitive",
  toolset: "analytics",
  op: "POST /experiments/{id}/start",
  preview: (a) =>
    `Start experiment ${String(a.id)}: its flag is switched on and subjects are exposed.`,
  description:
    "Start a draft experiment (POST /experiments/{id}/start): its flag is switched on and " +
    "subjects begin to be exposed to the variants. Needs the user's confirmation " +
    "(confirmationToken); a prod property also needs it as the environment confirmation. " +
    "experiment_results reads the readout once it runs.",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(
      c,
      `/experiments/${enc(str(a, "id"))}/start?${orgQuery(orgOf(a, c))}`,
      { method: "POST" },
      a.confirm === true ? { "x-confirm-environment": "prod" } : {},
    ),
};
