import { mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: integrations. */
export const tool: Tool = {
  name: "list_export_schemas",
  access: "read",
  toolset: "config",
  op: "GET /warehouse/exports/schemas",
  description:
    "The typed, versioned schema of every warehouse export dataset (events, profiles, audience_membership, event_changes, " +
    "identity_changes, consent_receipts): column names in file order, types (string, int64, float64, bool, timestamp, json), " +
    "nullability, the key a typed table upserts on and whether changed rows are exported again " +
    "(GET /warehouse/exports/schemas). These are the columns of Parquet files and typed tables; pass `dataset` for one.",
  inputSchema: obj({
    orgId: S.org,
    dataset: { type: "string", description: "Only this dataset" },
  }),
  run: async (a, c) => {
    const r = (await mgmt(c, `/warehouse/exports/schemas?${orgQuery(orgOf(a, c))}`)) as {
      datasets?: Record<string, unknown>;
    };
    const dataset = opt(a, "dataset");
    if (!dataset) return r;
    const hit = r.datasets?.[dataset];
    if (!hit) throw new Error(`unknown export dataset ${dataset}`);
    return { datasets: { [dataset]: hit } };
  },
};
