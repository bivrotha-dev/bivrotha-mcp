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
    "Create or update a recommendation catalog by name. `vector` {name, dimensions 8-1024, metric cosine|dot|l2} declares the item vector space that items' `vector` is checked against; omitted leaves the declaration as it is (clear_catalog_vectors removes it). Changing it while items hold vectors answers 409 vector_declared.",
  inputSchema: obj(
    {
      name: S.str,
      description: S.str,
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
      "/catalogs",
      put({
        name: a.name,
        description: a.description ?? "",
        ...(a.vector ? { vector: a.vector } : {}),
      }),
    ),
};
