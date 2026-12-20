import type { Tool } from "./_types.ts";
import { tool as get } from "./get_analytics_dimensions.ts";

/**
 * Group: analytics (AJ-92). The plan's name for `get_analytics_dimensions`: the same call
 * (GET /analytics/dimensions), so an agent written to either name finds it.
 */
export const tool: Tool = {
  ...get,
  name: "list_analytics_dimensions",
  op: "GET /analytics/dimensions",
  // written out so docs-facts reads them from the file
  access: "read",
  toolset: "analytics",
  description: `Alias of get_analytics_dimensions. ${get.description}`,
};
