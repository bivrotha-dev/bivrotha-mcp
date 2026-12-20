import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: observability (sensitive: request, delivery and alert records leave the platform). */
export const tool: Tool = {
  name: "log_drain_create",
  access: "sensitive",
  toolset: "config",
  op: "POST /log-drains",
  preview: (a) =>
    `Ship the ${String(a.stream)} stream of the org to a ${String(a.kind)} drain "${String(a.name)}": its records will leave the platform.`,
  description:
    "Create a log drain (POST /log-drains) that ships one stream to an HTTPS intake or an S3-compatible bucket, " +
    "from now on. kind https: config {url, authHeader?} and secrets {token?}; deliveries are NDJSON batches signed " +
    "with X-Bivrotha-Signature (the answer's signingSecret verifies them). kind object_storage: config {endpoint, " +
    "bucket, region?, prefix?} and secrets {accessKeyId, secretAccessKey}; gzip NDJSON objects. Streams: requests " +
    "(no bodies, no query strings), deliveries, alerts, audit. Needs the user's confirmation (confirmationToken).",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: { type: "string", enum: ["https", "object_storage"] },
      name: S.str,
      stream: { type: "string", enum: ["requests", "deliveries", "alerts", "audit"] },
      config: { type: "object", additionalProperties: { type: "string" } },
      secrets: { type: "object", additionalProperties: { type: "string" } },
      confirm: S.confirm,
    },
    ["kind", "name", "stream", "config"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/log-drains?${orgQuery(orgOf(a, c))}`,
      post({
        kind: a.kind,
        name: a.name,
        stream: a.stream,
        config: a.config,
        ...(a.secrets ? { secrets: a.secrets } : {}),
      }),
    ),
};
