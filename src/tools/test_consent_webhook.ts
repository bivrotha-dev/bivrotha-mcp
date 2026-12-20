import { json, mgmt, obj, orgOf, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: consent and signing keys (docs/consent/verified-receipts.md). */
export const tool: Tool = {
  name: "test_consent_webhook",
  access: "read",
  toolset: "people",
  op: "POST /consent/cmp-keys/test",
  openWorld: true,
  description:
    "Run a consent platform's webhook payload through the consent service's real checks without recording anything, and name the check that fails (headers, timestamp_window, kid_known, key_active, request_signature, replay, adapter_decode, property_known, receipt_fields, receipt_signature, issued_at). Pass the X-Consent-Kid, X-Consent-Timestamp and X-Consent-Signature values and the body exactly as signed; its property_id must be propertyId.",
  inputSchema: obj(
    {
      orgId: S.org,
      propertyId: S.property,
      cmp: { type: "string", description: "Adapter id (signed for the native signed receipt)" },
      kid: S.str,
      timestamp: S.str,
      signature: S.str,
      body: { type: "string", description: "The webhook body, exactly as signed" },
    },
    ["propertyId", "cmp", "kid", "timestamp", "signature", "body"],
  ),
  run: (a, c) =>
    mgmt(c, "/consent/cmp-keys/test", {
      method: "POST",
      ...json({
        orgId: orgOf(a, c),
        propertyId: str(a, "propertyId"),
        cmp: str(a, "cmp"),
        headers: {
          kid: str(a, "kid"),
          timestamp: str(a, "timestamp"),
          signature: str(a, "signature"),
        },
        body: str(a, "body"),
      }),
    }),
};
