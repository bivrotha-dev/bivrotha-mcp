import { mgmt, obj, opt, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: import runs (EV-96). */
export const tool: Tool = {
  name: "import_create",
  access: "write",
  toolset: "events",
  op: "POST /imports",
  sensitiveWhen: (a) => a.dryRun !== true,
  preview: (a) =>
    `Import a ${a.format} file ${a.sourceUrl ? "from a URL" : "sent in chunks"} into property ${a.propertyId} as events` +
    ` (${a.effects ?? "profile_only"}: ${a.effects === "all" ? "audiences, journeys and destinations will react" : "nothing is sent downstream"}). Run with dryRun: true first to check the mapping.`,
  description:
    "Start an import run: a CSV or NDJSON file of history turned into events. mode url: the service fetches sourceUrl (https, a signed link works, .gz inflated). mode upload: opens a run; the answer's uploadUrl takes the chunks from a server credential (the CLI does it: `bivrotha imports upload <id> --file f`). A CSV needs a mapping: eventName or eventNameColumn, subjectColumn (the person's id), timeColumn, purposes, attributes {name: column}. Every row is checked like a live event; effects defaults to profile_only (nothing is sent downstream). dryRun: true checks every row and stores nothing: do it first. A real run needs the user's confirmation (confirmationToken). Then follow it with import_get.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      mode: { type: "string", enum: ["url", "upload"] },
      sourceUrl: { type: "string", description: "https URL of the file (mode url)" },
      format: { type: "string", enum: ["csv", "ndjson"] },
      mapping: {
        type: "object",
        description: "How a row becomes an event; required for csv.",
        properties: {
          eventName: S.str,
          eventNameColumn: S.str,
          subjectColumn: S.str,
          accountColumn: S.str,
          timeColumn: S.str,
          purposes: { type: "array", items: { type: "string" } },
          attributes: { type: "object", description: "source column -> attribute name", additionalProperties: { type: "string" } },
        },
      },
      label: S.str,
      effects: { type: "string", enum: ["profile_only", "none", "all"] },
      dryRun: { type: "boolean" },
      confirm: S.confirm,
    },
    ["propertyId", "mode", "format"],
  ),
  run: (a, c) => {
    const body = {
      propertyId: a.propertyId,
      mode: a.mode,
      format: a.format,
      ...(opt(a, "sourceUrl") ? { sourceUrl: a.sourceUrl } : {}),
      ...(a.mapping ? { mapping: a.mapping } : {}),
      ...(opt(a, "label") ? { label: a.label } : {}),
      ...(opt(a, "effects") ? { effects: a.effects } : {}),
      dryRun: a.dryRun === true,
    };
    return mgmt(c, `/imports?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
