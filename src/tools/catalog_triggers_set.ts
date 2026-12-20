import type { Tool } from "./_types.ts";
import { tool as setCatalogTriggers } from "./set_catalog_triggers.ts";

/**
 * Group: recommendations. The plan's name (RC-45) for set_catalog_triggers: the same PUT, so a caller
 * that looks for `catalog_triggers_set` finds it. Behaviour, input and preview are the one tool's.
 */
export const tool: Tool = {
  ...setCatalogTriggers,
  name: "catalog_triggers_set",
  op: "PUT /catalogs/triggers",
  access: "write",
  toolset: "catalog",
  description: `${setCatalogTriggers.description} catalog_triggers_set is the same tool as set_catalog_triggers.`,
};
