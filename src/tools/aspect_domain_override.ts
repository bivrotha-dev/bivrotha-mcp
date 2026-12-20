import type { Tool } from "./_types.ts";
import { tool as setAspectDomain } from "./set_aspect_domain.ts";

/**
 * Group: orientation. The plan's name (MK-100) for set_aspect_domain: the same PUT, so a caller that
 * looks for `aspect_domain_override` finds it. Behaviour, input and preview are the one tool's.
 */
export const tool: Tool = {
  ...setAspectDomain,
  name: "aspect_domain_override",
  op: "PUT /aspects/domains/{domain}/override",
  // written out (as in set_aspect_domain) so docs-facts reads them from the file
  access: "write",
  toolset: "events",
  description: `${setAspectDomain.description} aspect_domain_override is the same tool as set_aspect_domain.`,
};
