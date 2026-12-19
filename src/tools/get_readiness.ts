import { enc, mgmt, obj, opt, orgQuery, S } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Args, Config, Tool } from "./_types.ts";

/** One step of `GET /properties/{id}/readiness`. */
export interface ReadinessStep {
  id: string;
  ok: boolean | null;
  manual: boolean;
  detail: string;
  fixUrl: string;
}
export interface Readiness {
  propertyId: string;
  ready: boolean;
  done: number;
  total: number;
  steps: ReadinessStep[];
}

/** The readiness of the given (or configured) property; doctor appends its steps. */
export const readinessOf = (a: Args, c: Config): Promise<Readiness> => {
  const id = opt(a, "propertyId") ?? c.propertyId;
  if (!id) throw new Error("propertyId is required (or set BIVROTHA_PROPERTY_ID)");
  // a single-org token needs no org; the API infers it
  const org = opt(a, "orgId") ?? c.orgId;
  const q = org ? orgQuery(org) : new URLSearchParams();
  return mgmt(c, `/properties/${enc(id)}/readiness?${q}`) as Promise<Readiness>;
};

/** Group: orientation. */
export const tool: Tool = {
  name: "get_readiness",
  access: "read",
  toolset: "config",
  output: OUT.get_readiness,
  description:
    "Is the property ready? The integration checklist (API reachable, key issued, domain and " +
    "consent gate, events with consent, test event, schemas and quarantine, no client secrets) " +
    "and the operational checks (consent receipts still arriving, an alert channel, a monitor " +
    "on a key event, the DPA signed, no key expiring within 30 days, no key with the full " +
    "scope). Each step has ok (null for the manual one), a detail, and fixUrl, the dashboard " +
    "page that fixes it. ready is true when every non-manual step is ok. Key prefixes only, " +
    "never a secret. Defaults to BIVROTHA_PROPERTY_ID.",
  inputSchema: obj({ orgId: S.org, propertyId: S.property }),
  run: (a, c) => readinessOf(a, c),
};
