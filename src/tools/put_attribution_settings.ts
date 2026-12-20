import { json, mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: analytics (AJ-98). */
export const tool: Tool = {
  name: "put_attribution_settings",
  access: "write",
  toolset: "analytics",
  op: "PUT /analytics/attribution/settings",
  preview: (a) =>
    `set the attribution settings${Array.isArray(a.channelRules) ? `: ${a.channelRules.length} channel rule(s)` : ""}${Array.isArray(a.codeParams) ? `, code parameters ${a.codeParams.join(", ")}` : ""}: reports regroup past touches at once; code parameters apply to events from the next 30 seconds`,
  description:
    "Set the channel rules and/or the referral-code parameters (PUT /analytics/attribution/settings; property.manage). A part you leave out is kept. channelRules is the whole ordered list (up to 50, first match wins; an empty list removes them): [{channel, when: {source?, medium?, referrerHost?, code?}}], where each list holds values any of which matches, referrerHost also matches sub-domains, and code is \"any\" or a list of codes. codeParams (1-10 names of letters, digits, _ . -) are where a referral code is read from in the page URL or the event attributes.",
  inputSchema: obj({
    orgId: S.org,
    channelRules: {
      type: "array",
      maxItems: 50,
      items: {
        type: "object",
        required: ["channel", "when"],
        additionalProperties: false,
        properties: {
          channel: { type: "string", maxLength: 64 },
          when: {
            type: "object",
            additionalProperties: false,
            properties: {
              source: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 50 },
              medium: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 50 },
              referrerHost: { type: "array", items: { type: "string" }, minItems: 1, maxItems: 50 },
              code: {
                anyOf: [
                  { const: "any" },
                  { type: "array", items: { type: "string" }, minItems: 1, maxItems: 50 },
                ],
              },
            },
          },
        },
      },
    },
    codeParams: {
      type: "array",
      minItems: 1,
      maxItems: 10,
      items: { type: "string", pattern: "^[A-Za-z0-9_.-]{1,40}$" },
    },
  }),
  run: (a, c) => {
    const { orgId: _o, ...body } = a;
    return mgmt(c, `/analytics/attribution/settings?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(body),
    });
  },
};
