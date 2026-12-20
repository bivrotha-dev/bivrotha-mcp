import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: destinations (always sensitive: data leaves the platform). */
export const tool: Tool = {
  name: "create_template_destination",
  access: "sensitive",
  toolset: "config",
  op: "POST /destinations",
  openWorld: true,
  preview: (a) =>
    `Create the custom HTTP destination "${String(a.name)}": events will be sent to ${String((a.template as { url?: unknown } | undefined)?.url ?? "its URL")}.`,
  description:
    "Create a destination that sends each event as an HTTP request you define (catalog id http.template): method, " +
    "an https URL, headers, auth and a JSON body per event name, written with {{ event.* }}, {{ consent.* }} and " +
    "{{ secret.<name> }} templates (filters lower, upper, trim, sha256, e164, unix). Secret values go in config " +
    "and are read as {{ secret.<name> }}; a literal credential is refused. Only the path and query of the URL " +
    "may be templated. Data leaves Bivrotha, so this needs the user's confirmation (confirmationToken). Check " +
    "the request with preview_destination.",
  inputSchema: obj(
    {
      orgId: S.org,
      name: S.str,
      config: {
        type: "object",
        additionalProperties: { type: "string" },
        description:
          "Secrets by name (letters, digits, _), read in the template as {{ secret.<name> }}",
      },
      template: {
        type: "object",
        description: "The request of the destination",
        properties: {
          method: { type: "string", enum: ["GET", "POST", "PUT", "PATCH", "DELETE"] },
          url: { type: "string", description: "https URL; {{ }} only in the path and query" },
          headers: { type: "object", additionalProperties: { type: "string" } },
          auth: {
            type: "object",
            properties: {
              type: { type: "string", enum: ["none", "bearer", "basic", "header", "query"] },
              token: { type: "string" },
              username: { type: "string" },
              password: { type: "string" },
              name: { type: "string" },
              value: { type: "string" },
            },
            required: ["type"],
          },
          body: {
            type: "object",
            description: "JSON body of every event; string values are templates",
          },
          bodies: {
            type: "object",
            description:
              "A JSON body per event name (a trailing * is a prefix, * is every other name); each value is a body object",
            additionalProperties: { type: "object" },
          },
          batch: {
            type: "object",
            properties: { size: { type: "integer", minimum: 1 }, key: { type: "string" } },
          },
          ratePerSec: { type: "number", minimum: 0 },
          purpose: {
            type: "string",
            description: "Consent purpose a subject must have granted (for example analytics)",
          },
        },
        required: ["url", "purpose"],
      },
      events: {
        type: "array",
        items: { type: "string" },
        description: "Only these event names (a trailing * is a prefix); omit for every event",
      },
      fieldMap: {
        type: "object",
        description:
          "Attribute -> a source path string, or a rule {from|value|template|each(+map), default, cast, hash} applied before the body is rendered",
      },
      confirm: S.confirm,
    },
    ["name", "template"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/destinations?${orgQuery(orgOf(a, c))}`,
      post({
        catalogId: "http.template",
        name: a.name,
        config: a.config ?? {},
        template: a.template,
        ...(a.events ? { events: a.events } : {}),
        ...(a.fieldMap ? { fieldMap: a.fieldMap } : {}),
      }),
    ),
};
