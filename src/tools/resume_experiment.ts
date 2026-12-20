import { enc, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags and experiments (AJ-83). */
export const tool: Tool = {
  name: "resume_experiment",
  access: "sensitive",
  toolset: "analytics",
  op: "POST /experiments/{id}/resume",
  preview: (a) =>
    `Resume experiment ${String(a.id)}: its flag is switched on again and subjects are exposed.`,
  description:
    "Resume a paused experiment (POST /experiments/{id}/resume): its flag is switched on again " +
    "and its exposure epoch is raised, so SDKs send their exposures again. Needs the user's " +
    "confirmation (confirmationToken); a prod property also needs it as the environment confirmation.",
  inputSchema: obj({ orgId: S.org, id: S.uuid, confirm: S.confirm }, ["id"]),
  run: (a, c) =>
    mgmt(
      c,
      `/experiments/${enc(str(a, "id"))}/resume?${orgQuery(orgOf(a, c))}`,
      { method: "POST" },
      a.confirm === true ? { "x-confirm-environment": "prod" } : {},
    ),
};
