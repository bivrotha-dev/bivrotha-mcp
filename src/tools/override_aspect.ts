import { enc, json, mgmt, obj, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "override_aspect",
  access: "write",
  toolset: "events",
  op: "PUT /aspects/{key}/override",
  idempotent: true,
  sensitiveWhen: (a) => a.purposes !== undefined || a.explicitConsent !== undefined,
  preview: (a) =>
    `replace the override of aspect ${String(a.key)}: purposes ${JSON.stringify(a.purposes ?? "standard")}, ` +
    `explicit consent ${String(a.explicitConsent ?? "standard")}, ` +
    `half-life ${String(a.halfLifeDays ?? "standard")} days, ` +
    `extra values ${JSON.stringify(a.extraValues ?? "none")}, ` +
    `value aliases ${JSON.stringify(a.valueAliases ?? "none")}, ` +
    `inferable ${String(a.inferable ?? "standard")}, ` +
    `guidance ${JSON.stringify(a.guidance ?? "standard")}`,
  description:
    "Override a standard aspect for this org (PUT /aspects/{key}/override): disabled, label, " +
    "purposes, explicitConsent, halfLifeDays (1 to 3650; sensitive aspects can only be shortened), " +
    "extraValues (members added to an enum aspect), valueAliases (your spelling -> a value, " +
    "case-insensitive), inferable (false keeps the value out of interest inference) and guidance " +
    "(MK-96: {when:{op:gte|lte|eq,value}, text, level:elevated|high}, the caution a purpose=security " +
    "profile context gives whoever drafts a reply; null clears your own). The call " +
    "replaces the whole override: anything you leave out goes back to the standard. " +
    "Special categories stay site-only with explicit consent.",
  inputSchema: obj(
    {
      orgId: S.org,
      key: S.str,
      disabled: { type: "boolean" },
      label: S.str,
      purposes: strs,
      explicitConsent: { type: "boolean" },
      halfLifeDays: { type: "integer", minimum: 1, maximum: 3650 },
      extraValues: strs,
      valueAliases: { type: "object", additionalProperties: { type: "string" } },
      inferable: { type: "boolean" },
      guidance: {
        type: ["object", "null"],
        properties: {
          when: {
            type: "object",
            properties: {
              op: { type: "string", enum: ["gte", "lte", "eq"] },
              value: { type: ["number", "boolean", "string"] },
            },
            required: ["op", "value"],
            additionalProperties: false,
          },
          text: { type: "string", minLength: 1, maxLength: 300 },
          level: { type: "string", enum: ["elevated", "high"] },
        },
        required: ["when", "text", "level"],
        additionalProperties: false,
      },
    },
    ["key"],
  ),
  run: (a, c) =>
    mgmt(c, `/aspects/${enc(str(a, "key"))}/override?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(
        Object.fromEntries(
          [
            "disabled",
            "label",
            "purposes",
            "explicitConsent",
            "halfLifeDays",
            "extraValues",
            "valueAliases",
            "inferable",
            "guidance",
          ]
            .filter((k) => a[k] !== undefined)
            .map((k) => [k, a[k]]),
        ),
      ),
    }),
};
