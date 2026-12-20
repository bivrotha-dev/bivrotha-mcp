/**
 * What makes a sensitive call safe from the model that makes it (DX-73): single-use confirmation
 * tokens bound to tool and arguments, the canonical hash helper, and the approval-policy flow.
 * Not a tool (the "_" prefix); server.ts re-exports the helpers. Web Crypto only, so the same file
 * runs in Node, the hosted endpoint and the browser.
 */
import { enc, HttpError, mgmt, orgOf, orgQuery, post } from "./_lib.ts";
import type { Args, Config, ConfirmationRecord, ConfirmationStore, Tool } from "./_types.ts";

/** Seconds a confirmation token stays valid. */
export const CONFIRMATION_TTL_S = 300;
export const TOKEN_PREFIX = "bvc_";

/**
 * JSON with object keys sorted at every level: the same bytes for the same data. The CLI's
 * planDigest (sdk/cli/src/apply/kinds/_lib.ts `stable`) uses this exact rule, so a digest computed
 * here equals the one `bivrotha apply` computes for the same value.
 */
export function canonicalJson(v: unknown): string {
  if (Array.isArray(v)) return `[${v.map(canonicalJson).join(",")}]`;
  if (v && typeof v === "object")
    return `{${Object.keys(v)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson((v as Record<string, unknown>)[k])}`)
      .join(",")}}`;
  return JSON.stringify(v ?? null);
}

/** Lower-case hex sha256 of a string. */
export async function sha256Hex(s: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** sha256 of the canonical JSON of a value: the digest an approval or a confirmation is bound to. */
export const canonicalHash = (v: unknown) => sha256Hex(canonicalJson(v));

/** A fresh token: bvc_ and 32 hex characters (128 bits). */
export function newConfirmationToken(): string {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return `${TOKEN_PREFIX}${Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")}`;
}

/**
 * The arguments a confirmation is bound to: everything except the two confirmation fields. A string
 * `confirm` is data, not the flag (reset_property takes the property's name), so it stays.
 */
export function boundArgs(a: Args): Args {
  const { confirm, confirmationToken: _t, ...rest } = a;
  return typeof confirm === "string" ? { ...rest, confirm } : rest;
}
export const argsHash = (a: Args) => canonicalHash(boundArgs(a));

/**
 * The in-process store the stdio server uses (one process, one user). Expired records are swept on
 * issue, so the map cannot grow without bound.
 */
export function memoryConfirmations(now: () => number = Date.now): ConfirmationStore {
  const m = new Map<string, ConfirmationRecord>();
  return {
    async issue(rec) {
      for (const [k, r] of m) if (r.exp <= now()) m.delete(k);
      m.set(rec.hash, rec);
    },
    async redeem(hash) {
      const r = m.get(hash) ?? null;
      m.delete(hash);
      return r;
    },
  };
}
const shared = memoryConfirmations();
export const storeOf = (c: Config): ConfirmationStore => c.confirmations ?? shared;

/** Issues a token for this tool and these arguments. */
export async function issueToken(c: Config, tool: string, a: Args, now = Date.now()) {
  const token = newConfirmationToken();
  await storeOf(c).issue({
    hash: await sha256Hex(token),
    tool,
    argsHash: await argsHash(a),
    exp: now + CONFIRMATION_TTL_S * 1000,
  });
  return token;
}

export type RedeemError =
  | "confirmation_token_invalid"
  | "confirmation_token_expired"
  | "confirmation_arguments_changed";

/**
 * Redeems a token for this call. The token is consumed whatever the outcome, so a wrong guess or a
 * changed argument costs the token: ask again and show the user the new change.
 */
export async function redeemToken(
  c: Config,
  token: string,
  tool: string,
  a: Args,
  now = Date.now(),
): Promise<RedeemError | null> {
  if (!token.startsWith(TOKEN_PREFIX)) return "confirmation_token_invalid";
  const rec = await storeOf(c).redeem(await sha256Hex(token));
  if (!rec || rec.tool !== tool) return "confirmation_token_invalid";
  if (rec.exp <= now) return "confirmation_token_expired";
  if (rec.argsHash !== (await argsHash(a))) return "confirmation_arguments_changed";
  return null;
}

export const REDEEM_TEXT: Record<RedeemError, string> = {
  confirmation_token_invalid:
    "confirmation_token_invalid: the token is unknown, already used, or was issued for another tool. Call the tool again without a token to get a new one.",
  confirmation_token_expired:
    "confirmation_token_expired: the token is older than 5 minutes. Call the tool again without a token to get a new one, and ask the user again.",
  confirmation_arguments_changed:
    "confirmation_arguments_changed: the arguments differ from the ones the user agreed to. Call the tool again without a token, describe the new change to the user and ask again.",
};

// ---------- approval policy (CFG-8) ----------

type Change = { op: "create" | "update" | "delete"; kind: string; name: string; fields: string[] };

/** The 409 the management API answers when the org's policy needs an approval for this write. */
function approvalGate(e: unknown): Change | null {
  if (!(e instanceof HttpError) || e.status !== 409) return null;
  let b: Record<string, unknown>;
  try {
    b = JSON.parse(e.body) as Record<string, unknown>;
  } catch {
    return null;
  }
  if (b.error !== "approval_required" || typeof b.kind !== "string" || typeof b.name !== "string")
    return null;
  const op = b.op === "create" || b.op === "delete" ? b.op : "update";
  return { op, kind: b.kind, name: b.name, fields: [] };
}

/** Same digest the CLI would compute for the same summary. */
export const approvalDigest = (summary: Change[]) => canonicalHash(summary);

/**
 * Runs a confirmed sensitive tool under the org's approval policy. A write the policy gates answers
 * 409 approval_required before anything changes; this files one approval request for it (idempotent
 * per open digest) and tells the agent to wait for a second member. When an approved request for
 * the same change already exists, the write is retried once with x-config-approval.
 */
export async function runWithApproval(tool: Tool, a: Args, c: Config): Promise<unknown> {
  try {
    return await tool.run(a, c);
  } catch (e) {
    const change = approvalGate(e);
    if (!change) throw e;
    let org: string;
    try {
      org = orgOf(a, c);
    } catch {
      throw e;
    }
    const summary = [change];
    const planDigest = await approvalDigest(summary);
    const found = (await mgmt(
      c,
      `/config/approvals?${orgQuery(org, { digest: planDigest, status: "approved" })}`,
    )) as { id?: string }[] | { items?: { id?: string }[] } | null;
    const list = Array.isArray(found) ? found : (found?.items ?? []);
    const approved = list.find((x) => typeof x.id === "string")?.id;
    if (approved) {
      const withHeader: Config = {
        ...c,
        fetch: (url: Parameters<typeof fetch>[0], init?: RequestInit) =>
          (c.fetch ?? fetch)(url, {
            ...init,
            headers: {
              ...(init?.headers as Record<string, string>),
              "x-config-approval": approved,
            },
          }),
      };
      return tool.run(a, withHeader);
    }
    const filed = (await mgmt(
      c,
      `/config/approvals?${orgQuery(org)}`,
      post({ planDigest, summary, comment: `requested by agent ${c.name ?? "bivrotha-mcp"}` }),
    )) as { id?: string; status?: string };
    return {
      approvalRequired: true,
      approvalId: filed.id,
      status: filed.status ?? "pending",
      change: `${change.op} ${change.kind} ${change.name}`,
      next: `The org requires a second member's approval for this change and nothing was changed. A second member must approve in the dashboard or with POST /config/approvals/${enc(String(filed.id))}; then call this tool again with the same arguments.`,
    };
  }
}
