import { mgmt, obj, orgOf, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent notice versions (docs/consent/regions-and-defaults.md, "Notice versions"). */
export const tool: Tool = {
  name: "consent_notice_impact",
  access: "read",
  toolset: "people",
  op: "POST /consent/notices/impact",
  description:
    "What a consent notice list would do before it is saved: for each material version, how many people hold a grant that turns stale once its grace days are over ({version, effectiveAt, invalidatesAt, subjects, byNoticeVersion, shareOfConsented}). Send the whole list as `notices` ({version, effectiveAt, material, graceDays, textHash}); omit it to measure the saved list. Reads only: nothing is saved and nobody is asked again. Needs data.read.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    notices: {
      type: "array",
      maxItems: 200,
      items: {
        type: "object",
        properties: {
          version: { type: "string" },
          effectiveAt: { type: "string", description: "ISO 8601 time with offset" },
          material: { type: "boolean" },
          graceDays: { type: "integer", minimum: 0, maximum: 365 },
          textHash: { type: "string", description: "SHA-256 of the notice text, lower-case hex" },
        },
        required: ["version", "effectiveAt"],
      },
    },
  }),
  run: (a, c) =>
    mgmt(
      c,
      "/consent/notices/impact",
      post({
        orgId: orgOf(a, c),
        ...(typeof a.propertyId === "string" ? { propertyId: a.propertyId } : {}),
        ...(Array.isArray(a.notices) ? { notices: a.notices } : {}),
      }),
    ),
};
