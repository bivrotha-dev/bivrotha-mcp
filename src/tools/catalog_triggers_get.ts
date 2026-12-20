import type { Tool } from "./_types.ts";
import { tool as getCatalogTriggers } from "./get_catalog_triggers.ts";

/**
 * Group: recommendations. The plan's name (RC-45) for get_catalog_triggers: the same GET, so a caller
 * that looks for `catalog_triggers_get` finds it. Behaviour and input are the one tool's.
 */
export const tool: Tool = {
  ...getCatalogTriggers,
  name: "catalog_triggers_get",
  op: "GET /catalogs/triggers",
  access: "read",
  toolset: "catalog",
  description: `${getCatalogTriggers.description} catalog_triggers_get is the same tool as get_catalog_triggers.`,
};
