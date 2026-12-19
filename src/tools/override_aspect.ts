import { enc, json, mgmt, obj, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "override_aspect",
  access: "write",
  sensitiveWhen: (a) => a.purposes !== undefined || a.explicitConsent !== undefined,
  preview: (a) =>
    `change consent of aspect ${String(a.key)}: purposes ${JSON.stringify(a.purposes ?? "unchanged")}, ` +
    `explicit consent ${String(a.explicitConsent ?? "unchanged")}`,
  description:
    "Override a standard aspect for this org (PUT /aspects/{key}/override): disabled, label, " +
    "purposes, explicitConsent. Special categories stay site-only with explicit consent.",
  inputSchema: obj(
    {
      orgId: S.org,
      key: S.str,
      disabled: { type: "boolean" },
      label: S.str,
      purposes: strs,
      explicitConsent: { type: "boolean" },
    },
    ["key"],
  ),
  run: (a, c) =>
    mgmt(c, `/aspects/${enc(str(a, "key"))}/override?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(
        Object.fromEntries(
          ["disabled", "label", "purposes", "explicitConsent"]
            .filter((k) => a[k] !== undefined)
            .map((k) => [k, a[k]]),
        ),
      ),
    }),
};
