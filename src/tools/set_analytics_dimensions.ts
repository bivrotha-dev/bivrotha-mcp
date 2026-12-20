import type { Tool } from "./_types.ts";
import { tool as put } from "./put_analytics_dimensions.ts";

/**
 * Group: analytics (AJ-92). The plan's name for `put_analytics_dimensions`: the same call
 * (PUT /analytics/dimensions), so an agent written to either name finds it.
 */
export const tool: Tool = {
  ...put,
  name: "set_analytics_dimensions",
  op: "PUT /analytics/dimensions",
  // written out so docs-facts reads them from the file
  access: "write",
  toolset: "analytics",
  description: `Alias of put_analytics_dimensions. ${put.description}`,
};
