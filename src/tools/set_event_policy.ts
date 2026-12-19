import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: events. */
export const tool: Tool = {
  name: "set_event_policy",
  access: "sensitive",
  preview: (a) =>
    `Replace the event policy of property ${String(a.propertyId)}: schemaMode=${String(a.schemaMode ?? "warn")}, ` +
    `piiMode=${String(a.piiMode ?? "flag")}, ${Object.keys((a.rules as object) ?? {}).length} rule(s). The edge applies it within ~30 seconds.`,
  description:
    "Replace a property's event policy: schemaMode, piiMode, sessionTimeoutSeconds (60..86400, default 1800: inactivity that ends a session) and rules (event glob -> {sampleRate 0..1, dailyBudget}). Events over budget or sampled out are dropped, so this needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      schemaMode: { type: "string", enum: ["off", "warn", "quarantine", "reject"] },
      piiMode: { type: "string", enum: ["off", "flag", "redact", "block"] },
      sessionTimeoutSeconds: { type: "integer", minimum: 60, maximum: 86400 },
      rules: {
        type: "object",
        additionalProperties: obj({
          sampleRate: { type: "number", minimum: 0, maximum: 1 },
          dailyBudget: { type: "integer", minimum: 1 },
        }),
      },
      confirm: S.confirm,
    },
    ["propertyId"],
  ),
  run: (a, c) => {
    const { orgId: _o, propertyId: _p, confirm: _c, ...body } = a;
    return mgmt(
      c,
      `/events/policy?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
      put(body),
    );
  },
};
