/**
 * The people whose profile is at a profile limit (`profileLimits` of GET /data-health, PF-112), as
 * a doctor row. Not a tool (the file starts with "_").
 */
import { type Check, mgmt, opt, orgQuery } from "./_lib.ts";
import type { Args, Config } from "./_types.ts";

interface ProfileLimitsBlock {
  subjects?: number;
  byLimit?: { limit: string; subjects: number }[];
  recent?: { subject: string; limits: string[]; since: string }[];
}

/**
 * ok when no subject is at a limit; warn naming the count, each limit with its subjects and the
 * newest subjects. `skip` when the server does not report it, so an older server never fails doctor.
 */
export async function profileLimitsCheck(a: Args, c: Config, org: string): Promise<Check> {
  const name = "profile.limits";
  let h: { profileLimits?: ProfileLimitsBlock };
  try {
    h = (await mgmt(
      c,
      `/data-health?${orgQuery(org, { propertyId: opt(a, "propertyId") ?? c.propertyId })}`,
    )) as typeof h;
  } catch (e) {
    return { name, status: "skip", detail: `not reachable: ${(e as Error).message}` };
  }
  const p = h?.profileLimits;
  if (!p || typeof p.subjects !== "number")
    return { name, status: "skip", detail: "the server does not report profile limits" };
  if (p.subjects === 0) return { name, status: "ok", detail: "no profile is at a limit" };
  const by = (p.byLimit ?? []).map((r) => `${r.limit} ${r.subjects}`).join(", ");
  const recent = (p.recent ?? [])
    .slice(0, 5)
    .map((r) => `${r.subject} (${r.limits.join(", ")})`)
    .join("; ");
  return {
    name,
    status: "warn",
    detail: `${p.subjects} subject${p.subjects === 1 ? " is" : "s are"} at a profile limit: ${by}. Newest: ${recent}. https://bivrotha.com/docs/limits`,
  };
}
