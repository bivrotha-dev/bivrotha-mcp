import { RULES, type RuleEntry } from "./rules.generated.ts";

export type { RuleEntry };

const byCode = new Map(
  RULES.flatMap((r) => [
    [r.code, r] as const,
    ...(r.deprecatedAliases ?? []).map((a) => [a, r] as const),
  ]),
);
const patterns = RULES.filter((r) => r.pattern).map(
  (r) => [new RegExp(r.pattern as string), r] as const,
);

/** The entry a code resolves to: the exact code, else the composite form it matches (bot:ua:curl/ is bot:ua:<token>). */
export function lookupRule(code: string): RuleEntry | undefined {
  return byCode.get(code) ?? patterns.find(([re]) => re.test(code))?.[1];
}

/** The advice for a code, or undefined when the registry does not know it. */
export const fixFor = (code: string): string | undefined => lookupRule(code)?.fix;

/**
 * The advice for the reason of a fate: a prefixed code as the edge returns it (schema:unknown_schema),
 * or the bare code of the engine (unknown_schema, withdrawn) that the agent endpoints return.
 */
export const hintFor = (reason: string): string | undefined =>
  reason.includes(":")
    ? fixFor(reason)
    : (fixFor(`schema:${reason}`) ?? fixFor(`consent:${reason}`) ?? fixFor(reason));

/** The entries a prefix or a substring of a code selects, for explain_code with a partial code. */
export const searchRules = (q: string): RuleEntry[] =>
  RULES.filter((r) => r.code.includes(q)).sort((a, b) => a.code.localeCompare(b.code));
