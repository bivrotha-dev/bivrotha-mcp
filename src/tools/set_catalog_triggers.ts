import { mgmt, obj, orgOf, orgQuery, put, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const NAMES = [
  "item_price_dropped",
  "item_back_in_stock",
  "item_sold",
  "new_item_from_followed_owner",
  "item_matched",
];
const cap = (what: string) => ({
  type: "object",
  description: what,
  properties: {
    max: { type: "integer", minimum: 1 },
    perSecs: { type: "integer", minimum: 60 },
  },
  required: ["max", "perSecs"],
  additionalProperties: false,
});
const trigger = {
  type: "object",
  properties: {
    enabled: {
      type: "boolean",
      description: "Switch the trigger on or off; on starts at the newest catalog change",
    },
    catalogs: {
      type: "array",
      items: { type: "string" },
      description: "Catalogs whose changes count; default all",
    },
    interactions: {
      type: "array",
      items: { type: "string", enum: ["item_saved", "offer_made", "item_added", "item_viewed"] },
      description: "Interactions that make a person concerned; default per trigger",
    },
    windowDays: { type: "integer", minimum: 1, maximum: 365, description: "Default 60" },
    minDropPct: {
      type: "number",
      minimum: 0,
      maximum: 100,
      description: "item_price_dropped only; default 5",
    },
    purpose: {
      type: "string",
      description: "The purpose the consent check uses; default marketing",
    },
    cap: cap("Most events of this trigger per person; default 3 a day"),
  },
  required: ["enabled"],
  additionalProperties: false,
};

/** Group: recommendations (docs/guides/catalog-triggers.md): catalog triggers (RC-93). */
export const tool: Tool = {
  name: "set_catalog_triggers",
  access: "write",
  toolset: "catalog",
  op: "PUT /catalogs/triggers",
  idempotent: true,
  description:
    "Switch catalog triggers on or off and set who is told and how often. Each trigger named is " +
    "replaced (a setting left out is back at its default); the others are unchanged. subjectCap " +
    "is the cap across all triggers (default 5 a day). A trigger switched on starts at the newest " +
    "catalog change, so nothing earlier is sent. A person is told only with consent for the " +
    "trigger's purpose. A journey that enters on a trigger that is off cannot be published. " +
    "Answers the state as get_catalog_triggers does.",
  inputSchema: obj({
    orgId: S.org,
    triggers: {
      type: "object",
      properties: Object.fromEntries(NAMES.map((n) => [n, trigger])),
      additionalProperties: false,
    },
    subjectCap: cap("Most events of all triggers together per person; default 5 a day"),
  }),
  run: (a, c) => {
    const body: Record<string, unknown> = {};
    for (const k of ["triggers", "subjectCap"]) if (a[k] !== undefined) body[k] = a[k];
    if (!Object.keys(body).length) throw new Error("give triggers or subjectCap");
    return mgmt(c, `/catalogs/triggers?${orgQuery(orgOf(a, c))}`, put(body));
  },
};
