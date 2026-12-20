import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations. */
export const tool: Tool = {
  name: "preview_function",
  access: "read",
  toolset: "config",
  op: "POST /destinations/functions/preview",
  description:
    "Run destination function code on a sample event (POST /destinations/functions/preview) and show the request " +
    "it builds, with secrets masked, or why nothing would be sent. Nothing is saved, sent or logged and no destination " +
    "has to exist. A source that does not compile answers 400 with line and column.",
  inputSchema: obj(
    {
      orgId: S.org,
      source: {
        type: "string",
        description: "JavaScript defining function request(event, config)",
      },
      allowedHosts: {
        type: "array",
        items: { type: "string" },
        description: "Hosts the request may go to",
      },
      event: {
        type: "object",
        description: "Sample event: name, and optionally attributes, context and subject",
        properties: {
          name: { type: "string" },
          attributes: { type: "object" },
          context: { type: "object" },
          subject: { type: "string" },
        },
        required: ["name"],
      },
      config: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "Secrets and public_* settings",
      },
      consentPurpose: { type: "string" },
    },
    ["source", "allowedHosts"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations/functions/preview?${orgQuery(orgOf(a, c))}`,
      post({
        function: { source: a.source, allowedHosts: a.allowedHosts },
        ...(a.event ? { event: a.event } : {}),
        ...(a.config ? { config: a.config } : {}),
        ...(a.consentPurpose ? { consentPurpose: a.consentPurpose } : {}),
      }),
    ),
};
