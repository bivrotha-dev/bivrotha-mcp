/**
 * What an org still uses that is deprecated (GET /api/v1/deprecations, DX-54). Shared by the
 * list_deprecations tool and doctor. Not a tool (the file starts with "_").
 */
import { type Check, mgmt, orgQuery } from "./_lib.ts";
import type { Config } from "./_types.ts";

export interface DeprecationItem {
  kind: string;
  key: string;
  count: number;
  lastSeenAt: string;
  lastActor: string | null;
  successor: string;
  since: string;
  sunset: string;
  daysLeft: number;
}
export interface DeprecationReport {
  windowDays: number;
  items: DeprecationItem[];
  sdkVersions: { sdk: string; version: string; status: string }[];
  clean: boolean;
}

/** A sunset closer than this many days turns the doctor check from warn to fail. */
export const FAIL_WITHIN_DAYS = 30;

export const deprecations = (c: Config, org: string, days?: number) =>
  mgmt(
    c,
    `/deprecations?${orgQuery(org, { days: days === undefined ? undefined : String(days) })}`,
  ) as Promise<DeprecationReport>;

/**
 * The doctor row: ok when nothing deprecated is in use, warn naming each key with its count,
 * successor and sunset, fail when a sunset is under 30 days away. `skip` when the server has no such
 * route, so an older server never fails doctor.
 */
export async function deprecationCheck(c: Config, org: string): Promise<Check> {
  const name = "deprecations";
  let r: DeprecationReport;
  try {
    r = await deprecations(c, org, 30);
  } catch (e) {
    return { name, status: "skip", detail: `not reachable: ${(e as Error).message}` };
  }
  const items = Array.isArray(r?.items) ? r.items : [];
  const old = (r?.sdkVersions ?? []).filter((s) => s.status === "below_min_supported");
  if (!items.length && !old.length)
    return { name, status: "ok", detail: "nothing deprecated in use in the last 30 days" };
  const lines = items.map((i) => {
    const use = i.successor || "see the docs";
    const when = i.sunset ? `sunset ${i.sunset}, ${i.daysLeft} days left` : "no sunset set";
    return `${i.key} (${i.count} calls; use ${use}; ${when})`;
  });
  for (const s of old) lines.push(`${s.sdk} ${s.version} is below the minimum supported version`);
  const urgent = items.some((i) => i.sunset && i.daysLeft < FAIL_WITHIN_DAYS);
  return {
    name,
    status: urgent ? "fail" : "warn",
    detail: `${lines.join("; ")}. https://bivrotha.com/docs/deprecation-policy`,
  };
}
