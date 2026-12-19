import { enc, mgmt, orgQuery } from "./_lib.ts";
import type { Config } from "./_types.ts";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/**
 * A warehouse check (connection test, model preview) answers 202 {checkId, status} when the worker
 * took longer than 25 seconds. Reads it until it is done, for up to about 30 more seconds.
 */
export async function settled(c: Config, org: string, first: unknown): Promise<unknown> {
  let cur = first as { checkId?: string; status?: string } | null;
  for (let i = 0; i < 6 && cur?.checkId && ["pending", "running"].includes(cur.status ?? ""); i++) {
    await (c.sleep ?? wait)(5000);
    const s = (await mgmt(c, `/warehouse/checks/${enc(cur.checkId)}?${orgQuery(org)}`)) as {
      status: string;
      result?: unknown;
      error?: string;
    };
    if (s.status === "ok") return s.result;
    if (s.status === "failed") throw new Error(s.error ?? "the check failed");
    cur = { checkId: cur.checkId, status: s.status };
  }
  return cur;
}
