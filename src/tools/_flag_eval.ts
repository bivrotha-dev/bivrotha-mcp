/**
 * The flags ruleset evaluator (docs/flags.md), kept here so this package has no dependencies. It
 * mirrors engine/crates/experiment and is pinned by the same vectors (sdk/flags-v2-vectors.json,
 * see evaluate_flag.test.ts).
 */
export interface FlagDoc {
  key: string;
  enabled: boolean;
  default_variant: string;
  variants: { key: string; weight: number; value?: unknown }[];
  audience?: string | null;
  rollout_pct?: number;
  rules?: {
    conditions?: { attr: string; op: string; value?: unknown }[];
    variant?: string;
    rollout_pct?: number;
  }[];
  environments?: string[] | null;
  start_at?: string | null;
  end_at?: string | null;
  purpose?: "personalization" | "necessary";
  bucket_by?: string;
}

export interface FlagCtx {
  subject?: string | undefined;
  personalization: boolean;
  segments?: string[] | undefined;
  traits?: Record<string, unknown> | undefined;
  preferences?: Record<string, unknown> | undefined;
  environment?: string | undefined;
  bucket_id?: string | undefined;
  now?: number | undefined;
}

const MASK = (1n << 64n) - 1n;
const enc = new TextEncoder();

/** FNV-1a 64 over the parts joined by 0xff, as a uniform number in [0, 1). */
export function bucket(salt: string, flag: string, subject: string): number {
  let h = 0xcbf29ce484222325n;
  for (const p of [salt, flag, subject])
    for (const b of [...enc.encode(p), 0xff]) h = ((h ^ BigInt(b)) * 0x100000001b3n) & MASK;
  return Number(h >> 11n) / 2 ** 53;
}

type Cond = NonNullable<NonNullable<FlagDoc["rules"]>[number]["conditions"]>[number];

function matches(c: Cond, ctx: FlagCtx): boolean {
  let actual: unknown;
  if (c.attr === "audience") actual = ctx.segments ?? [];
  else if (c.attr === "environment") actual = ctx.environment;
  else if (c.attr === "subject") actual = ctx.subject ?? "";
  else if (c.attr.startsWith("trait.")) actual = ctx.traits?.[c.attr.slice(6)];
  else if (c.attr.startsWith("preference.")) actual = ctx.preferences?.[c.attr.slice(11)];
  const missing = actual === undefined || actual === null;
  const list = Array.isArray(c.value) ? c.value : [c.value];
  const anyIn = (a: unknown) =>
    Array.isArray(a) ? a.some((x) => list.includes(x)) : list.includes(a);
  const cmp = (a: unknown): number | null => {
    const w = c.value;
    if (typeof a === "number" && typeof w === "number") return a === w ? 0 : a < w ? -1 : 1;
    if (typeof a === "string" && typeof w === "string") return a === w ? 0 : a < w ? -1 : 1;
    return null;
  };
  switch (c.op) {
    case "exists":
      return !missing;
    case "not_exists":
      return missing;
    case "not_in":
    case "neq":
      return missing || !anyIn(actual);
  }
  if (missing) return false;
  const o = cmp(actual);
  switch (c.op) {
    case "in":
    case "eq":
      return anyIn(actual);
    case "gt":
      return o !== null && o > 0;
    case "gte":
      return o !== null && o >= 0;
    case "lt":
      return o !== null && o < 0;
    case "lte":
      return o !== null && o <= 0;
    case "contains":
      if (typeof actual !== "string") return Array.isArray(actual) && actual.includes(c.value);
      return typeof c.value === "string" && actual.includes(c.value);
    default:
      return false;
  }
}

export interface FlagDecision {
  variant: string;
  value: unknown;
  exposure: boolean;
}

/** Evaluates one flag; the default variant whenever the flag is not served to this subject. */
export function evaluateFlag(flag: FlagDoc, ctx: FlagCtx): FlagDecision {
  const decide = (variant: string, exposure: boolean): FlagDecision => ({
    variant,
    value: flag.variants.find((v) => v.key === variant)?.value ?? variant,
    exposure,
  });
  const def = decide(flag.default_variant, false);
  const total = flag.variants.reduce((s, v) => s + v.weight, 0);
  const necessary = flag.purpose === "necessary";
  if (!flag.enabled || total === 0) return def;
  if (!necessary && (!ctx.personalization || !ctx.subject)) return def;
  const hashId =
    (flag.bucket_by ?? "subject") === "subject" ? ctx.subject : ctx.bucket_id || ctx.subject;
  const envs = flag.environments ?? [];
  if (envs.length && !(ctx.environment && envs.includes(ctx.environment))) return def;
  if (ctx.now !== undefined) {
    const start = flag.start_at ? Date.parse(flag.start_at) : Number.NaN;
    const end = flag.end_at ? Date.parse(flag.end_at) : Number.NaN;
    if (ctx.now < start || ctx.now >= end) return def; // NaN compares false: no bound
  }
  const split = (pct: number): FlagDecision => {
    if (!hashId || bucket("rollout", flag.key, hashId) * 100 >= Math.min(100, Math.max(0, pct)))
      return def;
    let at = bucket("variant", flag.key, hashId) * total;
    for (const v of flag.variants) {
      if (at < v.weight) return decide(v.key, true);
      at -= v.weight;
    }
    return def;
  };
  for (const r of flag.rules ?? []) {
    if ((r.conditions ?? []).every((c) => matches(c, ctx)))
      return r.variant !== undefined ? decide(r.variant, false) : split(r.rollout_pct ?? 100);
  }
  if (flag.audience && !(ctx.segments ?? []).includes(flag.audience)) return def;
  return split(flag.rollout_pct ?? 100);
}
