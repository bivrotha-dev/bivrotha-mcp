import { mgmt, obj, orgOf, orgQuery, put, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const filter = obj(
  {
    dim: {
      type: "string",
      description: "attr.<key> or an event dimension (country, currency, ...)",
    },
    op: { enum: ["eq", "neq", "in", "contains", "exists", "gt", "lt"] },
    value: {},
  },
  ["dim", "op"],
);

/** An experiment metric (AJ-78): what is measured per person after the first exposure. */
const metric = obj(
  {
    key: { type: "string", pattern: "^[a-z][a-z0-9_.-]{0,63}$" },
    event: S.str,
    where: { type: "array", maxItems: 10, items: filter },
    kind: { enum: ["conversion", "count", "sum", "retention", "funnel"], default: "conversion" },
    valueAttr: {
      type: "string",
      description: "kind sum: revenue (needs a where on currency) or attr.<key>",
    },
    windowSecs: { type: "integer", minimum: 60, maximum: 7776000 },
    retention: obj(
      {
        fromDay: { type: "integer", minimum: 0, maximum: 365 },
        toDay: { type: "integer", minimum: 1, maximum: 365 },
      },
      ["fromDay", "toDay"],
    ),
    after: obj({ event: S.str, where: { type: "array", maxItems: 10, items: filter } }, ["event"]),
  },
  ["event"],
);

/** A rollout guardrail (AJ-81): a metric that must not fall (drop) or grow (rise) by more than a limit. */
const guardrail = obj({
  event: S.str,
  metric: { ...metric, description: "default: the conversion of `event`; not a funnel" },
  direction: { enum: ["drop", "rise"], default: "drop" },
  maxDropPct: { type: "number", exclusiveMinimum: 0, maximum: 100 },
  maxChangePct: {
    type: "number",
    exclusiveMinimum: 0,
    maximum: 10000,
    description: "direction rise: largest tolerated relative growth, in percent",
  },
  minExposed: {
    type: "integer",
    minimum: 50,
    maximum: 1000000,
    description: "people per arm before it can trip; default 200",
  },
});

/** Group: flags. */
export const tool: Tool = {
  name: "save_flag",
  access: "write",
  toolset: "analytics",
  op: "PUT /flags/{key}",
  idempotent: true,
  preview: (a) =>
    `Save flag ${String(a.key)} on property ${String(a.propertyId)} (a prod property changes live traffic).`,
  description:
    "Create or update a flag or experiment on a property. Changes to a prod property are refused unless the user confirmed (send confirm: true with the confirmationToken from the first answer; sent as x-confirm-environment: prod).",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      key: { type: "string", pattern: "^[a-z][a-z0-9_.-]{0,63}$" },
      enabled: { type: "boolean" },
      defaultVariant: S.str,
      variants: {
        type: "array",
        items: obj({ key: S.str, weight: { type: "integer", minimum: 0 } }, ["key", "weight"]),
      },
      audience: { type: ["string", "null"] },
      rolloutPct: { type: "number", minimum: 0, maximum: 100 },
      guardrails: {
        type: "array",
        maxItems: 10,
        items: guardrail,
        description:
          "Rollout guardrails of a flag with no running experiment: a breach kills the flag. Each watches a metric before vs after the rollout for a drop (default) or a rise.",
      },
      guardrailBaselineDays: { type: "integer", minimum: 1, maximum: 28 },
      prerequisites: {
        type: "array",
        maxItems: 5,
        description:
          "Flags of the property that must serve the variant to the same person first, else this flag serves its default (no cycles).",
        items: obj({ flag: S.str, variant: S.str }, ["flag", "variant"]),
      },
      exclusionGroup: {
        type: ["string", "null"],
        description:
          "Exclusion group: flags of one group split the population so nobody is in two of them. Needs exclusionShare.",
      },
      exclusionShare: {
        type: ["number", "null"],
        exclusiveMinimum: 0,
        maximum: 100,
        description:
          "Percent of the exclusion group this flag owns; the server allocates the range.",
      },
      confirm: S.confirm,
    },
    ["propertyId", "key", "enabled", "defaultVariant", "variants", "rolloutPct"],
  ),
  run: (a, c) => {
    const { orgId: _o, propertyId: _p, confirm, ...body } = a;
    return mgmt(
      c,
      `/flags/${encodeURIComponent(str(a, "key"))}?${orgQuery(orgOf(a, c), { propertyId: str(a, "propertyId") })}`,
      put({ audience: null, ...body }),
      confirm === true ? { "x-confirm-environment": "prod" } : {},
    );
  },
};
