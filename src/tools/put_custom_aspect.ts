import { enc, json, mgmt, obj, orgOf, orgQuery, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const FIELDS = [
  "label",
  "description",
  "type",
  "values",
  "unit",
  "cardinality",
  "pii",
  "sensitivity",
  "category",
  "explicitConsent",
  "sources",
  "halfLifeDays",
  "purposes",
  "relations",
  "inferable",
];

/** Group: orientation. */
export const tool: Tool = {
  name: "put_custom_aspect",
  access: "write",
  toolset: "events",
  op: "PUT /aspects/custom/{key}",
  idempotent: true,
  sensitiveWhen: (a) => a.purposes !== undefined || a.explicitConsent !== undefined,
  preview: (a) =>
    `save the org's own aspect ${String(a.key)} (${String(a.type)}): purposes ${JSON.stringify(a.purposes ?? "default")}, ` +
    `explicit consent ${String(a.explicitConsent ?? "default")}, half-life ${String(a.halfLifeDays ?? "none")} days`,
  description:
    "Create or replace an aspect this org defines for itself, named x.<name> (PUT /aspects/custom/{key}). " +
    "It gets a type check, purposes, consent, decay, explain, audiences and lookalike like a standard " +
    "aspect, and stays inside the org: never a network or licensing purpose. label and type are " +
    "required; type is one of string, integer, number, boolean, date, datetime, enum, multi_enum, " +
    "money, ratio, score, range, array, map, object, id, entity_list and cannot change later (delete " +
    "and recreate). values lists the members of an enum. relations is a list of {type, to, weight}: " +
    "to is a standard key or another x.<name> of the org, and correlates_with, influences and predicts " +
    "need a weight in [-1, 1]. A sensitivity of special needs a category and explicit consent. " +
    "The call replaces the whole aspect: a field you leave out goes back to its default. " +
    "Read them with list_aspects (origin: org) and get_aspect.",
  inputSchema: obj(
    {
      orgId: S.org,
      key: { type: "string", pattern: "^x\\.[a-z0-9_]{1,64}$", description: "x.<name>" },
      label: S.str,
      description: S.str,
      type: S.str,
      values: strs,
      unit: S.str,
      cardinality: { type: "string", enum: ["one", "many"] },
      pii: { type: "string", enum: ["none", "indirect", "direct"] },
      sensitivity: { type: "string", enum: ["standard", "personal", "sensitive", "special"] },
      category: S.str,
      explicitConsent: { type: "boolean" },
      sources: strs,
      halfLifeDays: { type: "integer", minimum: 1, maximum: 3650 },
      purposes: strs,
      relations: {
        type: "array",
        items: {
          type: "object",
          properties: {
            type: { type: "string" },
            to: { type: "string" },
            weight: { type: "number", minimum: -1, maximum: 1 },
          },
          required: ["type", "to"],
        },
      },
      inferable: { type: "boolean" },
    },
    ["key", "label", "type"],
  ),
  run: (a, c) =>
    mgmt(c, `/aspects/custom/${enc(str(a, "key"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PUT",
      ...json(Object.fromEntries(FIELDS.filter((k) => a[k] !== undefined).map((k) => [k, a[k]]))),
    }),
};
