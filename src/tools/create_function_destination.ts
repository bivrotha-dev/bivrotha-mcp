import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: your code decides what leaves the platform). */
export const tool: Tool = {
  name: "create_function_destination",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations",
  preview: (a) =>
    `Create the function destination "${String(a.name)}": your code builds each request, sent only to ${
      Array.isArray(a.allowedHosts) ? a.allowedHosts.join(", ") : "its allowed hosts"
    }.`,
  description:
    "Create a destination whose request you write as JavaScript (catalog id custom.function): " +
    "function request(event, config) returns {method, url, headers?, body?} or null to send nothing. " +
    "It runs in a sandbox (no network, files or timers; 20 ms, 4 MiB). Write a secret as {{ secret.NAME }} " +
    "in what it returns, and set its value in config; the function never sees it. Config keys that start " +
    "with public_ are passed to the function as config. The request must be https to one of allowedHosts " +
    "(at most 5), default port, no redirects. Needs the connectors plan feature and a consentPurpose; at most 20 " +
    "per org. Data leaves Bivrotha, so this needs the user's confirmation (confirmationToken). Try the code first " +
    "with preview_function.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      source: {
        type: "string",
        description: "JavaScript defining function request(event, config)",
        maxLength: 65536,
      },
      allowedHosts: {
        type: "array",
        items: { type: "string" },
        minItems: 1,
        maxItems: 5,
        description: "Exact lower-case host names the function may send to",
      },
      consentPurpose: {
        type: "string",
        description: "Purpose a subject must have granted (for example analytics)",
      },
      config: {
        type: "object",
        additionalProperties: { type: "string" },
        description: "Secrets by name (letters, digits, _) and public_* settings",
      },
      transformation: {
        type: "string",
        description: "Name of a destination-scoped transformation to run first",
      },
      events: {
        type: "array",
        items: { type: "string" },
        description: "Only these event names; omit for every event",
      },
      confirm: S.confirm,
    },
    ["name", "source", "allowedHosts", "consentPurpose"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations?${orgQuery(orgOf(a, c))}`,
      post({
        catalogId: "custom.function",
        name: a.name,
        config: a.config ?? {},
        consentPurpose: a.consentPurpose,
        function: { source: a.source, allowedHosts: a.allowedHosts },
        ...(a.transformation ? { transformation: a.transformation } : {}),
        ...(a.events ? { events: a.events } : {}),
      }),
    ),
};
