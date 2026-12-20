import { obj, orgOf, S } from "./_lib.ts";
import { sdkVersions } from "./_sdk_versions.ts";
import type { Tool } from "./_types.ts";

/** Group: orientation. */
export const tool: Tool = {
  name: "list_sdk_versions",
  access: "read",
  toolset: "config",
  op: "GET /sdk-versions",
  description:
    "The SDK versions that sent events (GET /sdk-versions): SDK name, version, events, share of " +
    "all events, last seen, and a status against the version guidance in force: ok, " +
    "update_recommended (below the recommended version), below_min_supported or disabled " +
    "(listed in disabledSdkVersions), with the minSupported and recommended versions. Check it " +
    "before raising minSupported or disabling a version: the events listed for it are what the " +
    "change would touch. Window 1 to 90 days (default 1); propertyId limits it to one property.",
  inputSchema: obj({
    orgId: S.org,
    propertyId: S.property,
    days: { type: "integer", minimum: 1, maximum: 90, description: "Window in days (default 1)" },
  }),
  run: (a, c) =>
    sdkVersions(
      c,
      orgOf(a, c),
      typeof a.days === "number" ? Math.trunc(a.days) : undefined,
      typeof a.propertyId === "string" && a.propertyId ? a.propertyId : undefined,
    ),
};
