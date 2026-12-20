import { settled } from "./_check.ts";
import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** Group: warehouse (docs/reference/warehouse-models). */
export const tool: Tool = {
  name: "preview_warehouse_model",
  access: "read",
  toolset: "config",
  output: OUT.preview_warehouse_model,
  description:
    "Preview a warehouse model before it syncs: the warehouse worker runs the query for a few rows and answers the columns (with types), each sample row with the event a sync would send, the rows a sync would reject with the reason, and estimatedRows (null when counting took over 10 seconds). Nothing is staged, sent or recorded as a run. Give modelId for a saved model, or model (the body of POST /warehouse/models) for one that is not saved. A mapping column the query does not return answers 422 unknown_column naming it. The sample rows are customer data: show them to the user only, do not store them. At most 5 previews a minute per org.",
  inputSchema: obj({
    orgId: S.org,
    modelId: { ...S.uuid, description: "A saved model to preview" },
    model: { type: "object", description: "An unsaved model: the body of POST /warehouse/models" },
    limit: { type: "integer", minimum: 1, maximum: 100, description: "Sample rows, default 20" },
  }),
  run: async (a, c) => {
    const org = orgOf(a, c);
    const limit = a.limit === undefined ? {} : { limit: a.limit };
    let body: object;
    if (typeof a.modelId === "string" && a.modelId) body = { modelId: a.modelId, ...limit };
    else if (a.model && typeof a.model === "object") body = { ...a.model, ...limit };
    else throw new Error("give modelId, or model");
    return settled(c, org, await mgmt(c, `/warehouse/models/preview?${orgQuery(org)}`, post(body)));
  },
};
