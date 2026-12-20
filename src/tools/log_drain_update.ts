import { enc, json, mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability. */
export const tool: Tool = {
  name: "log_drain_update",
  access: "write",
  toolset: "config",
  op: "PATCH /log-drains/{id}",
  description:
    "Change a log drain (PATCH /log-drains/{id}): on/off, name, config or secrets; only the fields given change.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: { ...S.uuid, description: "The request id" },
      enabled: { type: "boolean" },
      name: S.str,
      config: { type: "object", additionalProperties: { type: "string" } },
      secrets: { type: "object", additionalProperties: { type: "string" } },
    },
    ["id"],
  ),
  run: (a, c) =>
    mgmt(c, `/log-drains/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json(
        Object.fromEntries(
          ["enabled", "name", "config", "secrets"]
            .filter((k) => a[k] !== undefined)
            .map((k) => [k, a[k]]),
        ),
      ),
    }),
};
