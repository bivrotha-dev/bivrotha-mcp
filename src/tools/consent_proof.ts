import { mgmt, obj, orgOf, orgQuery, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent (CS-17, docs/consent/dsr-retention-audit.md "Consent proof"). */
export const tool: Tool = {
  name: "consent_proof",
  access: "read",
  toolset: "people",
  op: "GET /consent/subject/proof",
  idempotent: true,
  description:
    "The signed proof of one person's consent history (GET /consent/subject/proof; needs the data.export right, and the export is audited with the person by hash): every stored change with its time, region, method, locale, notice hash and version, the credential that wrote it, the device class and the change before it, and the answer that wins for each scope, signed with the organisation's evidence key. Returns the signed envelope; check it offline with `bivrotha consent proof <subject> --verify`. 503 signing_unavailable when no signing key is configured: nothing is returned unsigned.",
  inputSchema: obj(
    {
      orgId: S.org,
      subject: {
        type: "string",
        minLength: 1,
        maxLength: 256,
        description: "The id events carry; account:<id> for an account id",
      },
      propertyId: { ...S.property, description: "Only the changes of this property" },
    },
    ["subject"],
  ),
  run: (a, c) =>
    mgmt(
      c,
      `/consent/subject/proof?${orgQuery(orgOf(a, c), {
        subject: str(a, "subject"),
        ...(typeof a.propertyId === "string" && a.propertyId ? { propertyId: a.propertyId } : {}),
      })}`,
    ),
};
