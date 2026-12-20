import { edge, obj, post, S, str, testEnvelope } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

/** One dry-run receipt (the edge's answer for ?dryRun=1), the parts this tool reads. */
interface DryReceipt {
  status?: string;
  engine?: { outcome?: string; quarantineReason?: string | null };
  engineConsent?: { decision?: string; reason?: string };
  identity?: {
    skipped?: string;
    wouldCreate?: boolean;
    wouldMerge?: { eventsMoved: number }[];
    conflict?: { reason: string } | null;
  };
}

/** Group: events. */
export const tool: Tool = {
  name: "dry_run_event",
  access: "read",
  toolset: "events",
  output: OUT.dry_run_event,
  edge: true,
  description:
    "Ask the edge what it would do with one event, and store nothing (?dryRun=1): the engine outcome (accept, quarantine or drop), the aspects mapping mode in force (engine.aspects.mode: auto, explicit or off) and for every field read or skipped as an aspect how it was recognised (via: key, alias, domain_object or annotation), its basis and what the engine makes of it (engine.aspects.items: accepted, coerced, type_rejected, consent_dropped, explicit_consent_dropped with removedFromEvent, disabled, ignored_mode or ignored_schema_field, with the rule and what would admit it in needs), the consent decision with the purposes kept and dropped and the reason, the identity outcome (would it create, link or merge profiles, and how many events would move), and the destinations it would reach. Use this to check whether an identify would merge two people before shipping: send the event `identify` with anonymousId and accountId. Both blocks are predictions at that instant. The identity block needs the server key and is absent for a public key.",
  inputSchema: obj(
    {
      event: S.str,
      props: { type: "object" },
      anonymousId: { type: "string", description: "The visitor's anonymous id" },
      accountId: S.str,
      purposes: {
        type: "array",
        items: { type: "string" },
        description: "Purposes the event claims, short names (default analytics)",
      },
    },
    ["event"],
  ),
  run: async (a, c) => {
    const anon = typeof a.anonymousId === "string" && a.anonymousId ? a.anonymousId : undefined;
    const env = testEnvelope(
      str(a, "event"),
      a.props,
      anon ?? `mcp-dry-${crypto.randomUUID()}`,
    ) as Record<string, unknown>;
    if (typeof a.accountId === "string" && a.accountId)
      (env.subject as Record<string, unknown>).accountId = a.accountId;
    if (Array.isArray(a.purposes) && a.purposes.length)
      env.purposes = a.purposes.map((p) => `PURPOSE_${String(p).toUpperCase()}`);
    const r = (await edge(c, "/v1/events?dryRun=1", post(env))) as { events?: DryReceipt[] };
    const receipt = r.events?.[0];
    const i = receipt?.identity;
    return {
      status: receipt?.status,
      outcome: receipt?.engine?.outcome,
      consent: receipt?.engineConsent,
      identity: i ?? "not shown: identity needs the server key",
      mergesPeople: i ? (i.wouldMerge?.length ?? 0) > 0 : undefined,
      receipt,
    };
  },
};
