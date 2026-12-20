import { edge, obj, post, str, uuidv7 } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const scalar = { type: ["string", "number", "boolean"] };
const valueOrList = { oneOf: [scalar, { type: "array", items: scalar, maxItems: 100 }] };
const byKey = (items: unknown) => ({
  type: "object",
  additionalProperties: items,
  maxProperties: 100,
});

/** The operator arguments of the tool, as the top-level body fields the edge reads. */
export function operatorFields(a: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [arg, field] of [
    ["setOnce", "$setOnce"],
    ["inc", "$inc"],
    ["append", "$append"],
    ["remove", "$remove"],
    ["unset", "$unset"],
  ] as const) {
    if (a[arg] !== undefined) out[field] = a[arg];
  }
  if (a.scope !== undefined) {
    if (a.scope !== "org" && a.scope !== "property")
      throw new Error('scope is "org" or "property"');
    if (a.scope === "property") out.scope = "property";
  }
  return out;
}

/** Group: profiles (EV-74). */
export const tool: Tool = {
  name: "set_traits",
  access: "write",
  toolset: "people",
  op: "POST /v1/traits",
  edge: true,
  description:
    "Write a person's customer traits through the edge (POST /v1/traits, property secret). `traits` holds plain values (null removes one). " +
    "The operators apply after them, in the order setOnce, inc, append, remove, unset; one key may be named by one operator: " +
    "setOnce {key: value} sets only when the trait has no value; inc {key: number} adds (a missing trait counts as 0); " +
    "append {key: value|[values]} adds to a list as a set (up to 100); remove {key: value|[values]} takes values out; unset [keys] removes traits. " +
    "A trait is last-write-wins by occurredAt (or seq when sent): an older write that arrives later is kept out and the event's fate warns trait_stale; an operator that does not fit the stored value warns trait_type. " +
    "Each operator applies once per eventId, so pass the same eventId to retry safely. Answers with the receipt; event_fate shows how it settled and lookup_profile with explain shows who set each trait.",
  inputSchema: obj(
    {
      subject: {
        type: "string",
        description: "account:<id> for an account, otherwise an anonymous id",
      },
      traits: { type: "object", description: "Plain trait values; null removes a trait" },
      setOnce: byKey(valueOrList),
      inc: byKey({ type: "number" }),
      append: byKey(valueOrList),
      remove: byKey(valueOrList),
      unset: { type: "array", items: { type: "string" }, maxItems: 100 },
      scope: {
        type: "string",
        enum: ["org", "property"],
        description:
          "org (default): the value is the person's, read from any property. property: the value belongs to the property of the key; other properties and the org-wide read never show it, and a property keeps one value per trait key.",
      },
      eventId: { type: "string", description: "Your UUIDv7, to retry without counting twice" },
      occurredAt: { type: "string", format: "date-time" },
      seq: {
        type: ["integer", "string"],
        description: "Your sequence number within the subject; the higher wins whatever occurredAt",
      },
      purposes: { type: "array", items: { type: "string" } },
    },
    ["subject"],
  ),
  run: async (a, c) => {
    const subject = str(a, "subject");
    const who = subject.startsWith("account:")
      ? { accountId: subject.slice("account:".length) }
      : { propertyIdScoped: subject };
    const ops = operatorFields(a);
    const traits = (a.traits ?? {}) as Record<string, unknown>;
    if (!Object.keys(traits).length && !Object.keys(ops).length)
      throw new Error("give traits or at least one operator");
    const env: Record<string, unknown> = {
      eventId: typeof a.eventId === "string" ? a.eventId : uuidv7(),
      occurredAt: typeof a.occurredAt === "string" ? a.occurredAt : new Date().toISOString(),
      subject: who,
      purposes:
        Array.isArray(a.purposes) && a.purposes.length ? a.purposes : ["PURPOSE_PERSONALIZATION"],
      attributes: traits,
      actor: { kind: "agent", id: "mcp" },
      ...ops,
    };
    if (a.seq !== undefined) {
      if (!/^\d{1,19}$/.test(String(a.seq)) || typeof a.seq === "boolean")
        throw new Error("seq must be a non-negative whole number");
      env.seq = a.seq;
    }
    return edge(c, "/v1/traits", post(env));
  },
};
