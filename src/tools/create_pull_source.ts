import { mgmt, obj, orgOf, orgQuery, post, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: pull sources (IN-40): it stores a credential that reads another system, so always sensitive. */
export const tool: Tool = {
  name: "create_pull_source",
  access: "sensitive",
  toolset: "config",
  op: "POST /sources/pulls",
  preview: (a) =>
    `Create a pull source "${String(a.name)}" that reads ${String(a.connector ?? "a bucket")} every ${String(a.scheduleMinutes)} minutes with a stored credential.`,
  description:
    "Create a pull source (POST /sources/pulls): kind vendor_api (connector: a connector id of the catalog that supports pulling; " +
    "its integration page says which key and config it needs) or bucket (config provider s3|gcs|azure|r2, bucket, " +
    "prefix, format ndjson|csv, mode events|traits, mapping). scheduleMinutes is 15 to 10080; since sets where " +
    "the first vendor run starts. The secret is a read-only credential, sealed and never returned; for a bucket it is " +
    "a JSON document. Needs the user's confirmation (confirmationToken) and approval like a connector.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      kind: { type: "string", enum: ["vendor_api", "bucket"] },
      connector: { type: "string", description: "Connector id of the catalog" },
      name: S.str,
      scheduleMinutes: { type: "integer", minimum: 15, maximum: 10080 },
      since: { type: "string", description: "RFC 3339; vendor_api only" },
      secret: S.str,
      config: { type: "object", additionalProperties: true },
      purposes: { type: "array", items: { type: "string" } },
      confirm: S.confirm,
    },
    ["propertyId", "kind", "name", "scheduleMinutes", "secret"],
  ),
  run: (a, c) => {
    const { orgId: _o, confirm: _c, confirmationToken: _t, ...body } = a;
    return mgmt(c, `/sources/pulls?${orgQuery(orgOf(a, c))}`, post(body));
  },
};
