import { mgmt, obj, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: integrations (IN-70). */
export const tool: Tool = {
  name: "integrations_status",
  access: "read",
  toolset: "config",
  op: "GET /integrations",
  description:
    "The integrations this org has connected and how each is doing in the last 24 hours (GET /integrations, IN-70): per integration its sources and `health.inbound` (lastEventAt, accepted24h, quarantined24h, signatureFailures24h, unmapped24h and lastError such as bad_signature) and `health.outbound` (destinationId, lastDeliveryAt, delivered24h, failed24h, lastError). Only connected integrations are listed; all=true lists the whole catalog. A source with signatureFailures24h and lastError bad_signature is signing with the wrong secret or the wrong key; one with accepted24h 0 and no lastError is not sending. Nothing is changed.",
  inputSchema: obj(
    {
      orgId: S.org,
      all: {
        type: "boolean",
        description: "List every catalog entry, not only the connected ones.",
      },
    },
    [],
  ),
  run: async (a, c) => {
    const rows = (await mgmt(c, `/integrations?${orgQuery(orgOf(a, c))}`)) as {
      id: string;
      connected?: boolean;
      health?: { inbound: unknown; outbound: unknown };
    }[];
    const list = Array.isArray(rows) ? rows : [];
    // an entry with a destination and no inbound source is connected in one direction only
    return a.all === true
      ? list
      : list.filter((i) => i.connected || i.health?.inbound || i.health?.outbound);
  },
};
