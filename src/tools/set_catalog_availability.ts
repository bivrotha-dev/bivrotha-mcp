import { edge, obj, post, S, testFlag } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: catalog stock and availability (MK-73). */
export const tool: Tool = {
  name: "set_catalog_availability",
  access: "write",
  toolset: "catalog",
  op: "POST /v1/catalogs/availability",
  edge: true,
  description:
    "Mark catalog items available or sold out right now (POST /v1/catalogs/availability, 1-1000 per call; needs the bvk_ server secret with the key scope `write:catalog`). The next recommend call leaves a sold item out; `appliedAt` is the instant from which that holds. Each entry has `id`, `available` and optionally `stock`; with `channel` only that channel's listing changes (and the item follows its offers), `externalId` narrows it to one listing. An id the catalog does not hold is returned in `unknown`: availability never creates or deletes an item, and a sold item stays in the catalog so `similar` still works from it. An item that goes from unavailable to available is stamped restockedAt.",
  inputSchema: obj(
    {
      catalog: S.str,
      items: {
        type: "array",
        minItems: 1,
        maxItems: 1000,
        items: {
          type: "object",
          properties: {
            id: { type: "string", minLength: 1, maxLength: 256 },
            available: { type: "boolean" },
            stock: { type: "integer", minimum: 0 },
            channel: { type: "string", pattern: "^[a-z0-9][a-z0-9_.-]{0,63}$" },
            externalId: { type: "string", maxLength: 256 },
          },
          required: ["id", "available"],
        },
      },
      test: testFlag,
    },
    ["items"],
  ),
  run: (a, c) =>
    edge(
      c,
      "/v1/catalogs/availability",
      post({ catalog: a.catalog ?? "default", items: a.items }),
      a.test === true,
    ),
};
