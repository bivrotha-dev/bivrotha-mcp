import { enc, mgmt, obj, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: properties (OP-18). */
export const tool: Tool = {
  name: "seed_property",
  access: "write",
  toolset: "config",
  op: "POST /properties/{id}/seed",
  description:
    "Fill a NON-PRODUCTION property with synthetic people (`synthetic:<n>`), consent and history from the v1 vocabulary, so dashboards, audiences and lookalikes have data. profiles 1 to 20000 (default 5000), days 1 to 365 (default 30). Deterministic: the same property, seed and sizes add nothing the second time. Seed events are not metered. Queues a job: {jobId, kind}; read progress with get_property_job. A production property answers 409 reset_refused_prod.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      profiles: { type: "integer", minimum: 1, maximum: 20000 },
      days: { type: "integer", minimum: 1, maximum: 365 },
      seed: { type: "integer", minimum: 0 },
    },
    ["propertyId"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/properties/${enc(str(a, "propertyId"))}/seed?${orgQuery(orgOf(a, c))}`,
      post({
        vocabulary: "v1",
        ...(typeof a.profiles === "number" ? { profiles: a.profiles } : {}),
        ...(typeof a.days === "number" ? { days: a.days } : {}),
        ...(typeof a.seed === "number" ? { seed: a.seed } : {}),
      }),
    ),
};
