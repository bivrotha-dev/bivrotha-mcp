import { mgmt, obj, opt, orgOf, post, S, str } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: analytics (docs/analytics.md, volume monitors). */
export const tool: Tool = {
  name: "monitor_create",
  access: "write",
  toolset: "analytics",
  op: "POST /analytics/monitors",
  description:
    "Create a volume monitor (POST /analytics/monitors) on an event, a source or an API key. Give exactly one of event, sourceId or keyId. " +
    "rule drop_to_zero, spike or both compares the last windowMinutes (5 to 1440, steps of 5) with the same window over the previous 7 days (factor is the spike multiple). " +
    "rule silent needs a sourceId or keyId and silentMinutes (5 to 1440): it alerts when the target has had no event for that long, without a baseline; activeHours limits the check to UTC hours. " +
    "Channels are emails or public https webhooks. Checked every minute for sources, keys, silent monitors and windows under an hour. List what it fired with GET /analytics/monitors/{id}/alerts.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: { type: "string", maxLength: 120 },
      event: { type: "string", description: "Event name to watch" },
      sourceId: {
        type: "string",
        format: "uuid",
        description: "Source id (a property id names its default source)",
      },
      keyId: { type: "string", format: "uuid", description: "API key id" },
      propertyId: S.property,
      rule: { enum: ["drop_to_zero", "spike", "both", "silent"] },
      factor: { type: "number", minimum: 1.1, maximum: 100 },
      windowMinutes: { type: "integer", minimum: 5, maximum: 1440, multipleOf: 5 },
      minBaseline: { type: "number", minimum: 0 },
      silentMinutes: { type: "integer", minimum: 5, maximum: 1440 },
      activeHours: {
        type: "object",
        properties: {
          fromHour: { type: "integer", minimum: 0, maximum: 23 },
          toHour: { type: "integer", minimum: 0, maximum: 23 },
        },
        required: ["fromHour", "toHour"],
      },
      channels: {
        type: "array",
        minItems: 1,
        maxItems: 10,
        items: {
          type: "object",
          properties: {
            kind: { enum: ["email", "webhook"] },
            to: { type: "string" },
            url: { type: "string" },
          },
          required: ["kind"],
        },
      },
    },
    ["name", "channels"],
  ),
  run: (a, c) => {
    const [event, sourceId, keyId] = [opt(a, "event"), opt(a, "sourceId"), opt(a, "keyId")];
    if ([event, sourceId, keyId].filter((x) => x !== undefined).length !== 1)
      throw new Error("give exactly one of event, sourceId and keyId");
    const target = event
      ? { type: "event", event }
      : sourceId
        ? { type: "source", sourceId }
        : { type: "key", keyId };
    const pass = [
      "propertyId",
      "rule",
      "factor",
      "windowMinutes",
      "minBaseline",
      "silentMinutes",
      "activeHours",
    ];
    return mgmt(
      c,
      "/analytics/monitors",
      post({
        orgId: orgOf(a, c),
        name: str(a, "name"),
        target,
        channels: a.channels,
        ...Object.fromEntries(pass.filter((k) => a[k] !== undefined).map((k) => [k, a[k]])),
      }),
    );
  },
};
