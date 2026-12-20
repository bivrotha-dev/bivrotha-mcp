import { evaluateFlag, type FlagDoc } from "./_flag_eval.ts";
import { edge, enc, obj, opt, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

interface Doc {
  environment?: string;
  flags?: FlagDoc[];
  traits?: Record<string, unknown>;
  segments?: string[];
  preferences?: Record<string, unknown>;
  bucketId?: string;
}

/** Group: flags. */
export const tool: Tool = {
  name: "evaluate_flag",
  access: "read",
  toolset: "analytics",
  output: OUT.evaluate_flag,
  edge: true,
  description:
    "Which variant of a flag one subject gets, and why: looks the subject up on the edge (the audiences they are in, the traits and preferences the rules read, their first seen id) and evaluates the flag the way an SDK does, under the subject's stored consent. A flag marked necessary is served without personalization consent. Needs a server key (bvk_ secret). Writes nothing and records no exposure.",
  inputSchema: obj(
    {
      propertyId: {
        ...S.property,
        description: "Property the key belongs to; defaults to BIVROTHA_PROPERTY_ID",
      },
      key: { type: "string", pattern: "^[a-z][a-z0-9_.-]{0,63}$" },
      subject: { type: "string", description: "Account id or anonymous id" },
    },
    ["key", "subject"],
  ),
  run: async (a, c) => {
    const subject = str(a, "subject");
    const ec = { ...c, propertyId: opt(a, "propertyId") ?? c.propertyId };
    const [doc, consent] = (await Promise.all([
      edge(ec, `/v1/flags?subject=${enc(subject)}`),
      edge(ec, `/v1/consent/${enc(subject)}`),
    ])) as [Doc, { purposes?: string[] }];
    const key = str(a, "key");
    const flag = doc.flags?.find((f) => f.key === key);
    if (!flag) return { key, found: false };
    const personalization = (consent.purposes ?? []).includes("personalization");
    const d = evaluateFlag(
      flag,
      {
        subject,
        personalization,
        segments: doc.segments,
        traits: doc.traits,
        preferences: doc.preferences,
        bucket_id: doc.bucketId,
        environment: doc.environment,
        now: Date.now(),
      },
      doc.flags,
    );
    return {
      key,
      found: true,
      subject,
      variant: d.variant,
      value: d.value,
      // true for a random assignment: an SDK would record one $exposure event
      wouldExpose: d.exposure,
      purpose: flag.purpose ?? "personalization",
      bucketBy: flag.bucket_by ?? "subject",
      personalizationConsent: personalization,
      segments: doc.segments ?? [],
      bucketId: doc.bucketId ?? null,
    };
  },
};
