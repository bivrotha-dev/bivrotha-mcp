import { type Config, type ElicitRequest, type ElicitResult, handleLine } from "./server.ts";
import { newConfirmationToken } from "./tools/_confirm.ts";

/** Seconds the user gets to answer a question put through the client (MCP elicitation). */
export const ELICIT_TIMEOUT_MS = 120_000;

type Pending = { resolve: (r: ElicitResult) => void; reject: (e: Error) => void; timer: number };

/**
 * The stdio transport: one JSON message per line in, one per line out through `write`. When the
 * client declares capabilities.elicitation on initialize, a sensitive tool call writes an
 * elicitation/create request on the same channel and waits for the client's response line (a message
 * without `method`); other messages keep being served meanwhile. Without the capability, or when the
 * client does not answer in time, the confirmation-token flow of server.ts applies.
 */
export function stdioServer(
  cfg: Config,
  write: (line: string) => void,
  timeoutMs = ELICIT_TIMEOUT_MS,
) {
  let elicitation = false;
  const pending = new Map<string, Pending>();
  const elicit = (req: ElicitRequest) =>
    new Promise<ElicitResult>((resolve, reject) => {
      const id = newConfirmationToken();
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error("elicitation timed out"));
      }, timeoutMs);
      pending.set(id, { resolve, reject, timer });
      write(
        JSON.stringify({
          jsonrpc: "2.0",
          id,
          method: "elicitation/create",
          params: { message: req.message, requestedSchema: req.requestedSchema },
        }),
      );
    });

  return async function onLine(line: string): Promise<void> {
    let m: Record<string, unknown> | undefined;
    try {
      const j = JSON.parse(line);
      if (j && typeof j === "object" && !Array.isArray(j)) m = j as Record<string, unknown>;
    } catch {
      // handleLine answers the parse error below
    }
    if (m && m.method === undefined && ("result" in m || "error" in m)) {
      // A response from the client: ours is the elicitation it was asked; anything else is dropped.
      const p = typeof m.id === "string" ? pending.get(m.id) : undefined;
      if (!p || typeof m.id !== "string") return;
      pending.delete(m.id);
      clearTimeout(p.timer);
      if (m.error !== undefined) p.reject(new Error("elicitation failed"));
      else {
        const r = (m.result ?? {}) as { action?: string; content?: { approve?: boolean } };
        const action = r.action === "accept" || r.action === "decline" ? r.action : "cancel";
        p.resolve({ action, ...(r.content ? { content: r.content } : {}) });
      }
      return;
    }
    if (m?.method === "initialize")
      elicitation = !!(m.params as { capabilities?: { elicitation?: unknown } } | undefined)
        ?.capabilities?.elicitation;
    const out = await handleLine(line, elicitation ? { ...cfg, elicit } : cfg);
    if (out) write(out);
  };
}
