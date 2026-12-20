import { mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import type { Tool } from "./_types.ts";

const KINDS = ["deploy", "incident", "campaign", "note"];

/** Group: analytics (IN-80). */
export const tool: Tool = {
  name: "annotations_create",
  access: "write",
  toolset: "analytics",
  op: "POST /analytics/annotations",
  description:
    "Mark a moment on the analytics time axis (a deploy, an incident, a campaign launch or a note), so a drop or a spike in a series can be read against it. GET /analytics/series and a time-grouped query return the marks of their range as annotations, and dashboards draw them as vertical lines. Idempotent on ref: a second call with the same ref returns the first mark and writes nothing. A mark holds a label (200 characters), an optional link and no personal data.",
  inputSchema: obj(
    {
      orgId: S.org,
      kind: { type: "string", enum: KINDS },
      label: { type: "string", minLength: 1, maxLength: 200, description: "e.g. v1.2.3" },
      at: { type: "string", format: "date-time", description: "ISO 8601; default now" },
      url: {
        type: "string",
        description: "A link to the release, incident or campaign (http or https)",
      },
      ref: {
        type: "string",
        maxLength: 200,
        description: "Your own id of the mark (a deploy id); makes the call idempotent",
      },
      propertyId: {
        type: "string",
        format: "uuid",
        description: "Omit for a mark about the whole org",
      },
    },
    ["kind", "label"],
  ),
  run: (a, c) => {
    const kind = str(a, "kind");
    if (!KINDS.includes(kind)) throw new Error(`kind is one of ${KINDS.join(", ")}`);
    const org = orgOf(a, c);
    const [url, ref, propertyId] = [opt(a, "url"), opt(a, "ref"), opt(a, "propertyId")];
    return mgmt(
      c,
      `/analytics/annotations?${orgQuery(org)}`,
      post({
        orgId: org,
        kind,
        label: str(a, "label"),
        at: opt(a, "at") ?? new Date().toISOString(),
        ...(url ? { url } : {}),
        ...(ref ? { ref } : {}),
        ...(propertyId ? { propertyId } : {}),
      }),
    );
  },
};
