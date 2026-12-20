import { mgmt, obj, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog items (MK-40). */
export const tool: Tool = {
  name: "put_catalog",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs",
  idempotent: true,
  description:
    "Create or update a recommendation catalog by name. `vector` {name, dimensions 8-1024, metric cosine|dot|l2} declares the item vector space that items' `vector` is checked against; omitted leaves the declaration as it is (clear_catalog_vectors removes it). `vectors` {name: {dim 8-1024, source client|computed|endpoint, metric, url, secretRef, input}} declares up to 4 named spaces instead (not together with `vector`): client spaces take the vectors items send as `vectors.<name>`, a computed space is filled by Bivrotha from the item's words, an endpoint space is fetched from your https embedding endpoint by the catalog job. Changing or removing a space that holds vectors answers 409 vector_space_locked unless `resetVectors` names it (that deletes its vectors). Changing it while items hold vectors answers 409 vector_declared. `soldRetentionDays` (1-365, default 90) is how long a sold or ended item stays readable before the catalog job deletes it; `stockFromEvents` (default false) lets a server-key purchase, order_completed or inventory_sold event lower stock and mark an item sold at 0 (restock with patch_catalog_items). `pairLevel` (auto, item or group; default auto) is the level viewed_together, bought_together, for_you, popular_in_segment and lookalike count at: auto reads what people did with the item and, where it has none, with the items of its product group (`productKey` on the catalog item, else same brand and category), item reads the item only, group reads the group first. `replaceMaxDeleteShare` (0-1, default 0.5) is the share of the catalog a replace may delete without force. Any one left out keeps its setting.",
  inputSchema: obj(
    {
      name: S.str,
      description: S.str,
      soldRetentionDays: { type: "integer", minimum: 1, maximum: 365 },
      stockFromEvents: { type: "boolean" },
      pairLevel: { type: "string", enum: ["auto", "item", "group"] },
      replaceMaxDeleteShare: { type: "number", minimum: 0, maximum: 1 },
      vectors: {
        type: "object",
        maxProperties: 4,
        additionalProperties: {
          type: "object",
          properties: {
            dim: { type: "integer", minimum: 8, maximum: 1024 },
            source: { type: "string", enum: ["client", "computed", "endpoint"] },
            metric: { type: "string", enum: ["cosine", "dot", "l2"] },
            url: S.str,
            secretRef: S.str,
            input: {
              type: "array",
              items: { type: "string", enum: ["image", "title", "description"] },
            },
          },
          required: ["dim", "source"],
        },
      },
      resetVectors: {
        type: "array",
        items: S.str,
        description: "Spaces whose stored vectors this call deletes",
      },
      vector: {
        type: "object",
        properties: {
          name: S.str,
          dimensions: { type: "integer", minimum: 8, maximum: 1024 },
          metric: { type: "string", enum: ["cosine", "dot", "l2"] },
        },
        required: ["name", "dimensions", "metric"],
      },
    },
    ["name"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/catalogs${
        Array.isArray(a.resetVectors) && a.resetVectors.length
          ? `?resetVectors=${encodeURIComponent(a.resetVectors.join(","))}`
          : ""
      }`,
      put({
        name: a.name,
        description: a.description ?? "",
        ...(a.vector ? { vector: a.vector } : {}),
        ...(a.vectors ? { vectors: a.vectors } : {}),
        ...(a.soldRetentionDays === undefined ? {} : { soldRetentionDays: a.soldRetentionDays }),
        ...(a.stockFromEvents === undefined ? {} : { stockFromEvents: a.stockFromEvents }),
        ...(a.pairLevel === undefined ? {} : { pairLevel: a.pairLevel }),
        ...(a.replaceMaxDeleteShare === undefined
          ? {}
          : { replaceMaxDeleteShare: a.replaceMaxDeleteShare }),
      }),
    ),
};
