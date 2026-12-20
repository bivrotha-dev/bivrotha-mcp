import { enc, json, mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "update_property",
  access: "write",
  toolset: "config",
  op: "PUT /properties/{id}",
  idempotent: true,
  sensitiveWhen: (a) => a.sharingMode !== undefined,
  preview: (a) => `Change the property's sharing mode to "${String(a.sharingMode)}".`,
  description:
    "Change a property's niche, environment, time zone, sharing mode, guest retention (guestRetentionDays, 1 to 395) or test mode (testMode: every call to the property, " +
    "its public key included, is a test call; events are kept out of profiles, destinations, billing and " +
    "the network), interestAttributes (the event attributes that become this property's private interests: " +
    "[{attribute, kind?, bands?, weight?}], at most 12; null follows the org's list from set_interest_settings; " +
    "422 for size or a sensitive term), networkSample (dev and staging only: the property reads synthetic network " +
    "interests, a sample lift and sample benchmarks, each marked sample: true; 409 " +
    "network_sample_production otherwise), and declare the origins that are not websites (origins.add / origins.remove: browser extensions " +
    "like chrome-extension://<id>, desktop webviews like tauri://localhost, `native` for apps that send no Origin, " +
    "`null` on dev properties). Changing sharing mode needs the user's confirmation (confirmationToken). " +
    "Origin changes on a prod property need confirm: true (sent as x-confirm-environment: prod). " +
    "A sharing mode change in network or collab lists the property's domains publicly (GET /network/members, " +
    "the /network page) when it is a production property; the answer's effect says exactly what, and " +
    "dryRun: true shows it without saving. Changing environment or testMode needs confirmEnvironment, the new value " +
    "(the new environment; `test` or `live` for a test-mode change alone), sent as x-confirm-environment; without it " +
    "the server answers 409 environment_change_unconfirmed and lists what the change does (past usage is never re-rated; " +
    "in an org with environment isolation a change across environment spaces is 409 environment_change_moves_data: use clone_property).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      nicheNode: { type: ["string", "null"] },
      secondaryNicheNode: {
        type: ["string", "null"],
        description: "A second taxonomy node for a property that spans two niches; null clears it",
      },
      sharingMode: { enum: ["private", "network", "collab"] },
      environment: { enum: ["dev", "staging", "prod"] },
      timezone: {
        type: "string",
        description:
          "IANA time zone (for example America/Los_Angeles) that defines the property's day: daily event budgets reset at its local midnight and analytics days start there. Default UTC.",
      },
      testMode: {
        type: "boolean",
        description: "true: every call to this property is a test call",
      },
      guestRetentionDays: {
        type: ["integer", "null"],
        minimum: 1,
        maximum: 395,
        description:
          "Days an anonymous (guest) profile of this property is kept after its last event; above 30 only while the visitor's consent receipt is live; cannot exceed the org's event retention; null = the org default (30)",
      },
      interestAttributes: {
        type: ["array", "null"],
        maxItems: 12,
        items: {
          type: "object",
          additionalProperties: false,
          required: ["attribute"],
          properties: {
            attribute: S.str,
            kind: { type: "string", pattern: "^[a-z][a-z0-9_]{0,31}$" },
            bands: { type: "array", minItems: 1, maxItems: 10, items: { type: "number" } },
            weight: { type: "number", minimum: 0, maximum: 20 },
          },
        },
        description:
          "Event attributes that become this property's private interests; null = the org's list",
      },
      networkSample: {
        type: "boolean",
        description:
          "true: a dev or staging property reads synthetic network interests, lift and benchmarks marked sample: true",
      },
      origins: obj({
        add: { type: "array", items: S.str, maxItems: 50 },
        remove: { type: "array", items: S.str, maxItems: 50 },
      }),
      confirmEnvironment: {
        type: "string",
        enum: ["dev", "staging", "prod", "test", "live"],
        description:
          "Required with environment or testMode when it changes: the new environment, or test / live for a test-mode change alone",
      },
      confirm: S.confirm,
    },
    ["propertyId"],
  ),
  run: async (a, c) => {
    const { orgId: _o, propertyId: _p, confirm, confirmEnvironment, origins, ...body } = a;
    const base = `/properties/${enc(str(a, "propertyId"))}`;
    // origins are their own resource: PUT /properties/{id}/origins, after the property fields
    const doc = Object.keys(body).length
      ? await mgmt(
          c,
          `${base}?${orgQuery(orgOf(a, c))}`,
          { method: "PUT", ...json(body) },
          typeof confirmEnvironment === "string"
            ? { "x-confirm-environment": confirmEnvironment }
            : {},
        )
      : undefined;
    if (origins === undefined) return doc;
    const changed = await mgmt(
      c,
      `${base}/origins`,
      put({ orgId: orgOf(a, c), ...(origins as Record<string, unknown>) }),
      confirm === true ? { "x-confirm-environment": "prod" } : {},
    );
    return doc === undefined ? changed : { property: doc, origins: changed };
  },
};
