import { mgmt, obj, orgOf, orgQuery, post, S, str, strs } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const BY_KIND: Record<string, string[]> = {
  new_aspect: ["aspect"],
  new_value: ["key", "values", "valueAliases"],
  merge: ["canonical", "duplicates"],
  relation: ["from", "type", "to", "weight"],
};

/** Group: orientation. */
export const tool: Tool = {
  name: "propose_aspect_change",
  access: "write",
  toolset: "events",
  op: "POST /aspects/proposals",
  preview: (a) =>
    `propose a ${String(a.kind)} change to the standard aspect map for review by the platform owner: ${String(a.reason)}`,
  description:
    "Propose a change to the standard aspect map (POST /aspects/proposals); the review team decides. " +
    "kind is new_aspect (aspect: {key: <domain>.<name>, label, description of 30+ characters, type, " +
    "values for an enum, sources, halfLifeDays (or null), cardinality, pii, sensitivity, purposes, " +
    "relations}), new_value (key of an enum aspect, values to add, optional valueAliases " +
    "{spelling: value}), merge (canonical, duplicates of the same type) or relation (from, type, to, " +
    "weight for correlates_with, influences and predicts). reason says what you need it for. The same " +
    "change again returns the proposal that exists. 409 aspect_exists, value_exists, relation_exists " +
    "(the map already has it) or proposal_limit (50 pending); 422 with the field when it cannot be " +
    "applied. Until it is accepted use an org value (override extraValues) or your own x.<name> " +
    "aspect (put_custom_aspect). Read the answer with list_all (path /aspects/proposals) or get the " +
    "status of one proposal there.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: { type: "string", enum: Object.keys(BY_KIND) },
      reason: { type: "string", minLength: 1, maxLength: 2000 },
      aspect: { type: "object", description: "new_aspect: the aspect proposed" },
      key: S.str,
      values: strs,
      valueAliases: { type: "object", additionalProperties: { type: "string" } },
      canonical: S.str,
      duplicates: strs,
      from: S.str,
      type: S.str,
      to: S.str,
      weight: { type: "number", minimum: -1, maximum: 1 },
    },
    ["kind", "reason"],
  ),
  run: (a, c) => {
    const kind = str(a, "kind");
    const fields = BY_KIND[kind];
    if (!fields) throw new Error(`kind is one of ${Object.keys(BY_KIND).join(", ")}`);
    const body: Record<string, unknown> = { kind, reason: str(a, "reason") };
    for (const f of fields) if (a[f] !== undefined) body[f] = a[f];
    return mgmt(c, `/aspects/proposals?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
