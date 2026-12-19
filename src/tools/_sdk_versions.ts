/**
 * The SDK versions that sent events, against the version guidance in force (GET /sdk-versions,
 * DX-56). Shared by the list_sdk_versions tool and doctor. Not a tool (the file starts with "_").
 */
import { type Check, mgmt, orgQuery } from "./_lib.ts";
import type { Config } from "./_types.ts";

export interface SdkVersionRow {
  sdk: string;
  version: string;
  events: number;
  share: number;
  lastSeenAt: string | null;
  status: "ok" | "update_recommended" | "below_min_supported" | "disabled";
  minSupported: string | null;
  recommended: string | null;
  disabled: boolean;
  kind?: "sdk" | "source";
}
export interface SdkVersionReport {
  windowDays: number;
  versions: SdkVersionRow[];
}

export const sdkVersions = (c: Config, org: string, days?: number, propertyId?: string) =>
  mgmt(
    c,
    `/sdk-versions?${orgQuery(org, {
      days: days === undefined ? undefined : String(days),
      propertyId,
    })}`,
  ) as Promise<SdkVersionReport>;

const pct = (s: number) => `${(s * 100).toFixed(s > 0 && s < 0.01 ? 2 : 1)}%`;
const at = (r: SdkVersionRow) => `${r.sdk}@${r.version || "unknown"} (${pct(r.share)} of events)`;

/**
 * The doctor row: ok when no SDK in the last day is behind the guidance, warn naming each version
 * below `recommended`, fail naming each below `minSupported` or disabled. `skip` when the server
 * has no such route, so an older server never fails doctor.
 */
export async function sdkVersionCheck(
  c: Config,
  org: string,
  propertyId?: string,
): Promise<Check> {
  const name = "sdk.versions";
  let r: SdkVersionReport;
  try {
    r = await sdkVersions(c, org, 1, propertyId);
  } catch (e) {
    return { name, status: "skip", detail: `not reachable: ${(e as Error).message}` };
  }
  const sdks = (Array.isArray(r?.versions) ? r.versions : []).filter((v) => v.kind !== "source");
  if (!sdks.length) return { name, status: "ok", detail: "no SDK sent events in the last 24 h" };
  const bad = sdks.filter((v) => v.status === "below_min_supported" || v.status === "disabled");
  const old = sdks.filter((v) => v.status === "update_recommended");
  if (!bad.length && !old.length)
    return { name, status: "ok", detail: `${sdks.map(at).join(", ")}; none behind the guidance` };
  const lines = [
    ...bad.map((v) => {
      const why =
        v.status === "disabled" ? "disabled" : `below the minimum supported ${v.minSupported}`;
      return `${at(v)} is ${why}`;
    }),
    ...old.map((v) => `${at(v)} is below the recommended ${v.recommended}`),
  ];
  return {
    name,
    status: bad.length ? "fail" : "warn",
    detail: `${lines.join("; ")}. https://bivrotha.com/docs/sdk-stability`,
  };
}
