import { mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: identity. */
export const tool: Tool = {
  name: "unmerge_identities",
  access: "write",
  toolset: "people",
  op: "POST /identity/unmerge",
  // A dry run changes nothing; a real run splits profiles and needs the user's confirmation.
  sensitiveWhen: (a) => a.dryRun === false,
  preview: (a) =>
    `Reverse every active merge from ${String(a.from)} to ${String(a.to)}` +
    `${a.method ? ` by ${String(a.method)}` : ""}: the profiles split again and their events go back.`,
  description:
    "Reverse every active merge in a time window, newest first (POST /identity/unmerge with a filter, EV-84). from and to are required and at most 31 days apart; method, source and propertyId narrow it; list_identity_merges shows what matches. dryRun defaults to true: it answers matched, eventsMoved and the first merges and changes nothing. With dryRun false it reverses up to limit merges (default 1000, at most 5000; more is true when others match) and needs confirm: true. A later event that carries both ids joins the profiles again unless the cause is fixed.",
  inputSchema: obj(
    {
      orgId: S.org,
      from: { type: "string", description: "Window start (RFC 3339 or a date)" },
      to: { type: "string", description: "Window end, at most 31 days after from" },
      method: {
        type: "string",
        enum: [
          "property_id",
          "account_id",
          "contact_token",
          "tenant_contact",
          "network_handoff",
          "external_id",
          "manual",
        ],
      },
      source: { type: "string", description: "A property id, alias, api or network" },
      propertyId: S.property,
      limit: { type: "integer", minimum: 1, maximum: 5000 },
      dryRun: { type: "boolean", description: "Default true: count only" },
      confirm: S.confirm,
    },
    ["from", "to"],
  ),
  run: (a, c) => {
    const filter: Record<string, string> = { from: str(a, "from"), to: str(a, "to") };
    for (const k of ["method", "source", "propertyId"] as const) {
      const v = opt(a, k);
      if (v) filter[k] = v;
    }
    return mgmt(
      c,
      `/identity/unmerge?${orgQuery(orgOf(a, c))}`,
      post({
        filter,
        dryRun: a.dryRun !== false,
        ...(typeof a.limit === "number" ? { limit: a.limit } : {}),
      }),
    );
  },
};
