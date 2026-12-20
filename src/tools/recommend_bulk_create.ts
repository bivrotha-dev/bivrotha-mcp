import { mgmt, obj, opt, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations. RC-49: one recommend request ranked for a whole audience or list, in the background. */
export const tool: Tool = {
  name: "recommend_bulk_create",
  access: "write",
  toolset: "analytics",
  op: "POST /recommend/bulk",
  description:
    "Rank one recommendation request for an audience or a list of up to 100,000 subjects in the background (for example a weekly e-mail digest). `request` is the body of `recommend` without the person: slot, limit 1 to 20, purpose (send marketing for e-mail), filters. Send exactly one of audienceId and subjects. Returns {id, status: queued, total}: poll it with recommend_bulk_status until done, then download `resultUrl` (NDJSON, one {subject, recId, strategy, items, personalized, fallback} line per recipient, kept 7 days). skipNonPersonal leaves out, and does not bill, recipients whose answer is not personal. Each row written counts one lookup (429 quota_exceeded when none are left). destination writes the files to a warehouse object-store connection. A repeated idempotencyKey with the same body returns the same run.",
  inputSchema: obj(
    {
      orgId: S.org,
      request: {
        type: "object",
        description:
          "The recommend body without the person, for example {slot: 'digest', limit: 5, purpose: 'marketing'}",
      },
      audienceId: { ...S.uuid, description: "Every member of this audience (or use subjects)" },
      subjects: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        maxItems: 100000,
        description: "Up to 100,000 subjects (or use audienceId)",
      },
      skipNonPersonal: {
        type: "boolean",
        description: "Leave out recipients with a non-personal answer; default false",
      },
      destination: {
        type: "object",
        properties: { connectionId: S.uuid, prefix: S.str },
        required: ["connectionId"],
        additionalProperties: false,
        description:
          "Also write <prefix>/recommend-bulk/<id>/part-<n>.ndjson.gz to this object-store connection",
      },
      idempotencyKey: S.str,
    },
    ["request"],
  ),
  run: (a, c) => {
    if (typeof a.request !== "object" || a.request === null) throw new Error("request is required");
    if ((a.audienceId === undefined) === (a.subjects === undefined))
      throw new Error("give exactly one of audienceId and subjects");
    return mgmt(
      c,
      `/recommend/bulk?${orgQuery(orgOf(a, c))}`,
      post({
        request: a.request,
        ...(opt(a, "audienceId") ? { audienceId: a.audienceId } : {}),
        ...(a.subjects !== undefined ? { subjects: a.subjects } : {}),
        ...(a.skipNonPersonal !== undefined ? { skipNonPersonal: a.skipNonPersonal } : {}),
        ...(a.destination !== undefined ? { destination: a.destination } : {}),
        ...(opt(a, "idempotencyKey") ? { idempotencyKey: a.idempotencyKey } : {}),
      }),
    );
  },
};
