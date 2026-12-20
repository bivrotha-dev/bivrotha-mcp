import { mgmt, obj, orgOf, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "register_property",
  access: "write",
  toolset: "config",
  op: "POST /properties",
  sensitiveWhen: (a) => a.sharingMode !== undefined && a.sharingMode !== "private",
  preview: (a) =>
    `Create a property with sharing mode "${String(a.sharingMode)}": its data becomes available beyond this org.`,
  description:
    "Register a new property (site/app) in an org. Sharing modes other than private need the user's confirmation (confirmationToken).",
  inputSchema: obj({
    orgId: S.org,
    nicheNode: {
      type: "string",
      description: "Taxonomy node id from GET /api/v1/network/taxonomy, e.g. commerce.fashion",
    },
    secondaryNicheNode: {
      type: "string",
      description:
        "A second taxonomy node when the property spans two niches; network block lists match a property by either niche",
    },
    sharingMode: {
      enum: ["private", "network", "collab"],
      description:
        "private: nothing leaves the org. network: consenting visitors' scored interests cross; get cold-start interests, lookalikes, benchmarks. collab: network plus clean rooms you approve. See /docs/network",
    },
    environment: { enum: ["dev", "staging", "prod"] },
    timezone: {
      type: "string",
      description:
        "IANA time zone (for example America/Los_Angeles) that defines the property's day: daily event budgets reset at its local midnight and analytics days start there. Default UTC.",
    },
    confirm: S.confirm,
  }),
  run: (a, c) =>
    mgmt(
      c,
      "/properties",
      post({
        orgId: orgOf(a, c),
        ...(a.nicheNode ? { nicheNode: a.nicheNode } : {}),
        ...(a.secondaryNicheNode ? { secondaryNicheNode: a.secondaryNicheNode } : {}),
        ...(a.sharingMode ? { sharingMode: a.sharingMode } : {}),
        ...(a.environment ? { environment: a.environment } : {}),
        ...(a.timezone ? { timezone: a.timezone } : {}),
      }),
    ),
};
