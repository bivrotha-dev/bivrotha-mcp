import { mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: sandbox data (EV-110). */
export const tool: Tool = {
  name: "seed_sandbox",
  access: "write",
  toolset: "config",
  op: "POST /sandbox/seed",
  description:
    "Fill a DEVELOPMENT property (environment dev) with realistic, labelled traffic through the normal ingest path (POST /sandbox/seed): people, sessions, purchases, refunds, a person on two devices (a merge) and two people on one device (an identity conflict). scenario: marketplace (default), storefront, subscription or mobile_app. subjects 10 to 2000 (default 500), days 1 to 90 (default 30), seed (default 1; the same seed adds nothing the second time). Every event is labelled provenance.importId seed-<jobId>. Queues a job: {jobId, status, estimate: {events, subjects}}; read progress {subjectsDone, eventsSent, identifies, refunds} with get_job. Any other environment answers 409 not_a_dev_property; 409 seed_running while one is queued or running. Remove it with clear_sandbox.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      scenario: {
        type: "string",
        enum: ["marketplace", "storefront", "subscription", "mobile_app"],
      },
      subjects: { type: "integer", minimum: 10, maximum: 2000 },
      days: { type: "integer", minimum: 1, maximum: 90 },
      seed: { type: "integer", minimum: 0 },
    },
    ["propertyId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/sandbox/seed?${orgQuery(orgOf(a, c))}`,
      post({
        propertyId: str(a, "propertyId"),
        ...(typeof a.scenario === "string" ? { scenario: a.scenario } : {}),
        ...(typeof a.subjects === "number" ? { subjects: a.subjects } : {}),
        ...(typeof a.days === "number" ? { days: a.days } : {}),
        ...(typeof a.seed === "number" ? { seed: a.seed } : {}),
      }),
    ),
};
