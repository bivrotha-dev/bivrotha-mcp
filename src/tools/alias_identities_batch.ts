import { edge, obj, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const pair = obj(
  {
    anonymousId: { type: "string", minLength: 1, maxLength: 256 },
    accountId: { type: "string", minLength: 1, maxLength: 256 },
    observedAt: {
      type: "string",
      format: "date-time",
      description: "When the link was seen (not in the future); default now",
    },
  },
  ["anonymousId", "accountId"],
);

/** Group: events. */
export const tool: Tool = {
  name: "alias_identities_batch",
  access: "write",
  toolset: "people",
  op: "POST /v1/alias/batch",
  edge: true,
  // A dry run changes nothing; a real run merges profiles and needs the user's confirmation.
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Join ${Array.isArray(a.pairs) ? a.pairs.length : 0} anonymous ids to accounts: ` +
    "their profiles and events merge.",
  description:
    "Join up to 1000 anonymous ids to accounts in one call (POST /v1/alias/batch, EV-89). One bad pair never fails the others: each result has a status (merged, linked, noop, denied, conflict, frozen, invalid) and, when refused, error.details (conflictId, reason, accounts, profiles). observedAt back-fills history in its real order: load aliases first, then import the events. dryRun reports what would happen and changes nothing; a real run merges profiles and needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      pairs: { type: "array", minItems: 1, maxItems: 1000, items: pair },
      dryRun: { type: "boolean", description: "Report only; nothing is changed" },
      confirm: S.confirm,
    },
    ["pairs"],
  ),
  run: (a, c) => {
    const pairs = a.pairs;
    if (!Array.isArray(pairs) || pairs.length < 1 || pairs.length > 1000)
      throw new Error("pairs must be 1 to 1000 entries");
    const dryRun = a.dryRun === true ? { dryRun: true } : {};
    return edge(c, "/v1/alias/batch", post({ pairs, ...dryRun }));
  },
};
