import { enc, mgmt, obj, opt, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: connectors (IN-39). */
export const tool: Tool = {
  name: "test_connector_source",
  access: "read",
  toolset: "config",
  op: "POST /connectors/{connector}/{sourceKey}/test",
  description:
    "Dry run of an inbound connector source (POST /connectors/{connector}/{sourceKey}/test): shows what a sample " +
    "request would become without ingesting, queueing or counting it. Answers wouldAccept with the events " +
    "(eventName, subject, occurredAt, purposes, attributes, identifierKinds), or the first refusal with its code: " +
    "bad_signature, stale_timestamp, unmapped_type, bad_payload or invalid_envelope. body is the raw body as a string " +
    "(needed for a form body such as type=signup&user=u1, with contentType application/x-www-form-urlencoded) or a JSON " +
    "object; mapping tries an unsaved mapping; checkSignature also verifies the signature headers. Changes nothing.",
  inputSchema: obj(
    {
      orgId: S.org,
      connector: { type: "string", description: "Connector id, for example generic" },
      sourceKey: { type: "string" },
      body: {
        description: "The sample body: the raw text of a request, or a JSON object",
        oneOf: [{ type: "string" }, { type: "object" }],
      },
      headers: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "Request headers the connector reads (event type, timestamp, signature)",
      },
      contentType: {
        type: "string",
        description: "The body's type; application/json for an object",
      },
      checkSignature: { type: "boolean", description: "Also verify the signature (default false)" },
      mapping: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "Try this mapping instead of the saved one",
      },
    },
    ["connector", "sourceKey", "body"],
  ),
  run: (a, c) => {
    const contentType = opt(a, "contentType");
    return mgmt(
      c,
      `/connectors/${enc(str(a, "connector"))}/${enc(str(a, "sourceKey"))}/test?${orgQuery(orgOf(a, c))}`,
      {
        method: "POST",
        body: JSON.stringify({
          body: a.body,
          ...(a.headers && typeof a.headers === "object" ? { headers: a.headers } : {}),
          ...(contentType ? { contentType } : {}),
          ...(a.checkSignature === true ? { checkSignature: true } : {}),
          ...(a.mapping && typeof a.mapping === "object" ? { mapping: a.mapping } : {}),
        }),
      },
    );
  },
};
