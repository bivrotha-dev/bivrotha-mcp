import { mgmt, obj, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: external engagement signals of catalog items (MK-76). */
export const tool: Tool = {
  name: "put_catalog_signals",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs/items/signals",
  description:
    "Store views and saves another system counted for catalog items (1-1000 per call): a marketplace's own statistics or a page counter. They are kept apart from first-party events and blended into `popular` and `trending` at the catalog's `externalSignalWeight` (default 0.25; 0 turns them off; set with put_catalog). `semantics` says what a number is: `daily`, `lifetime` (a running total: the difference from the previous report counts, so the first report counts 0 and a decrease is a reset), `rolling_7d` or `rolling_30d` (divided by 7 or 30). `asOf` is within the last 35 days. A later report for the same item, channel and day replaces the earlier one. Ids the catalog does not hold come back in `unknown`. Items ranked mainly by these counts carry the reason `popular_elsewhere`.",
  inputSchema: obj(
    {
      catalog: S.str,
      signals: {
        type: "array",
        minItems: 1,
        maxItems: 1000,
        items: {
          type: "object",
          properties: {
            id: { type: "string", minLength: 1, maxLength: 256 },
            channel: { type: "string", pattern: "^[a-z0-9][a-z0-9_.-]{0,63}$" },
            views: { type: "integer", minimum: 0 },
            saves: { type: "integer", minimum: 0 },
            asOf: { type: "string", description: "RFC 3339, within the last 35 days" },
            semantics: { enum: ["lifetime", "rolling_7d", "rolling_30d", "daily"] },
            clicks: {
              type: "boolean",
              description: "The counts are click-throughs, weighted twice a view",
            },
          },
          required: ["id", "asOf", "semantics"],
        },
      },
    },
    ["signals"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      "/catalogs/items/signals",
      put({ catalog: a.catalog ?? "default", signals: a.signals }),
    ),
};
