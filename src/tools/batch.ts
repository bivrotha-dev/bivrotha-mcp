import { mgmt, obj, opt } from "./_lib.ts";
import type { Args, Tool } from "./_types.ts";

/** The requests of a call, as far as their methods are concerned. */
const requests = (a: Args): { method?: unknown; path?: unknown }[] =>
  Array.isArray(a.requests) ? (a.requests as { method?: unknown; path?: unknown }[]) : [];
const writes = (a: Args) => requests(a).filter((r) => r.method !== "GET");

/** Group: bulk (DX-88). */
export const tool: Tool = {
  name: "batch",
  access: "write",
  toolset: "events",
  op: "POST /batch",
  // A dry run changes nothing; a real batch with a write can change anything the token may.
  sensitiveWhen: (a) => a.dryRun !== true && writes(a).length > 0,
  preview: (a) =>
    `Run ${requests(a).length} management API requests in order (${writes(a).length} of them writes: ` +
    `${writes(a)
      .map((r) => `${String(r.method)} ${String(r.path)}`)
      .join(", ")})${a.atomic === true ? ", all or nothing in one transaction" : ""}. ` +
    "Run with dryRun: true first to see what each would do.",
  description:
    "POST /batch: run up to 50 management API requests in order with your credentials, each " +
    "{id?, method, path below /api/v1, body?}. atomic: true runs them all in one database " +
    "transaction, all or nothing: later requests see earlier writes (a catalog, the slot that " +
    "uses it and the SDK config that goes with them), and the first non-2xx rolls everything back " +
    "(committed: false, the requests that had succeeded carry rolledBack: true, the rest status 0). " +
    "A request that writes outside the database (an engine write such as PUT /schemas, a " +
    "destination, a custom hostname, a webhook delivery) cannot be rolled back: the batch answers " +
    "409 batch_not_atomic naming those requests in routes, and changes nothing. dryRun: true runs " +
    "the whole batch as a dry run and rolls everything back, each result being that request's " +
    "dry-run result (response, diff, requires, events). stopOnError skips the rest after the " +
    "first non-2xx. An idempotencyKey is for the whole batch call; a request inside an atomic " +
    "batch cannot carry its own.",
  inputSchema: obj(
    {
      requests: {
        type: "array",
        minItems: 1,
        maxItems: 50,
        items: obj(
          {
            id: { type: "string", maxLength: 64, description: "Echoed back to match results" },
            method: { type: "string", enum: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
            path: {
              type: "string",
              description:
                "Below /api/v1, with its query: /audiences/{id}?orgId=...&propertyId=...",
            },
            body: { description: "JSON body of the request" },
          },
          ["method", "path"],
        ),
      },
      atomic: { type: "boolean", description: "All or nothing, in one transaction" },
      dryRun: { type: "boolean", description: "Run everything as a dry run and roll it back" },
      stopOnError: { type: "boolean", description: "Skip the rest after the first non-2xx" },
      idempotencyKey: { type: "string", description: "Idempotency-Key of the whole batch call" },
    },
    ["requests"],
  ),
  run: (a, c) => {
    const key = opt(a, "idempotencyKey");
    const body = {
      requests: a.requests,
      ...(a.atomic === true ? { atomic: true } : {}),
      ...(a.dryRun === true ? { dryRun: true } : {}),
      ...(a.stopOnError === true ? { stopOnError: true } : {}),
    };
    return mgmt(
      c,
      "/batch",
      { method: "POST", body: JSON.stringify(body) },
      key ? { "idempotency-key": key } : {},
    );
  },
};
