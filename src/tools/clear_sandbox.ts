import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: sandbox data (EV-110). */
export const tool: Tool = {
  name: "clear_sandbox",
  access: "sensitive",
  toolset: "config",
  op: "DELETE /sandbox/seed",
  destructive: true,
  preview: (a) =>
    `Delete every event the sample-traffic seeds of property ${String(a.propertyId)} made (no undo copy) and erase the seeded people (ids starting seed_). Events and people that did not come from a seed stay.`,
  description:
    "Remove what the seeds of a development property made (DELETE /sandbox/seed): the events labelled seed-<jobId> and the seeded people (an erasure request). Queues a job: {jobId, status}; read it with get_job. 409 not_a_dev_property for any other environment; 409 seed_running while a seed or clear is queued or running. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj({ orgId: S.org, propertyId: S.property, confirm: S.confirm }, ["propertyId"]),
  run: (a, c) =>
    mgmt(c, `/sandbox/seed?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`, {
      method: "DELETE",
    }),
};
