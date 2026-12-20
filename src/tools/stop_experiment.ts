import { enc, mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: flags and experiments (DX-75). */
export const tool: Tool = {
  name: "stop_experiment",
  access: "sensitive",
  toolset: "analytics",
  op: "POST /experiments/{id}/stop",
  preview: (a) =>
    a.ship
      ? `Stop experiment ${String(a.id)} and serve variant "${String(a.ship)}" to everyone from now on.`
      : `Stop experiment ${String(a.id)}: subjects are no longer exposed.`,
  description:
    "Stop a running experiment (POST /experiments/{id}/stop). With ship, that variant is served " +
    "to everyone from now on. Needs the user's confirmation (confirmationToken); a prod " +
    "property also needs it as the environment confirmation. Read experiment_results first. " +
    "With disableFlag the flag is switched off as well; without it the flag keeps serving the split.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      ship: { ...S.str, description: "The variant to serve to everyone from now on" },
      disableFlag: { type: "boolean", description: "Switch the flag off as well" },
      confirm: S.confirm,
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/experiments/${enc(str(a, "id"))}/stop?${orgQuery(orgOf(a, c))}`,
      post({
        ...(opt(a, "ship") ? { ship: opt(a, "ship") } : {}),
        ...(a.disableFlag === true ? { disableFlag: true } : {}),
      }),
      a.confirm === true ? { "x-confirm-environment": "prod" } : {},
    ),
};
