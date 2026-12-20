import { enc, json, mgmt, obj, orgOf, orgQuery, S, str, strs } from "./_lib.js";
import type { Tool } from "./_types.js";

/** Group: sources. */
export const tool: Tool = {
  name: "update_source",
  access: "write",
  toolset: "events",
  op: "PATCH /sources/{id}",
  description:
    "Change a source: its name (the id stays, history follows), tags, silentAfterMinutes (alert when it sends nothing for that long; null turns it off), a public source's allowedOrigins and appIds, or the controls the edge enforces within about 30 seconds: paused (403 source_paused), allowedEvents (names or `prefix*`; others get event_not_allowed), schemaMode, ratePerSecond, dailyBudget, allowedIps (server sources), testMode and skewCorrection. Each list replaces the stored one; null clears schemaMode, ratePerSecond and dailyBudget. The kind cannot change; the built-in `default` source cannot be edited.",
  inputSchema: obj(
    {
      orgId: S.org,
      id: S.uuid,
      name: { type: "string", minLength: 1, maxLength: 128 },
      tags: strs,
      allowedOrigins: strs,
      appIds: strs,
      silentAfterMinutes: { type: ["integer", "null"], minimum: 5, maximum: 10080 },
      paused: { type: "boolean", description: "true: the edge refuses the source's writes." },
      allowedEvents: {
        ...strs,
        description:
          "Event names or `prefix*`; identify, traits and group count as names. Empty: all.",
      },
      schemaMode: { enum: ["off", "warn", "quarantine", "reject", null] },
      ratePerSecond: { type: ["integer", "null"], minimum: 1, maximum: 100000 },
      dailyBudget: { type: ["integer", "null"], minimum: 1 },
      allowedIps: { ...strs, description: "Server sources: addresses or CIDRs. Empty: any." },
      testMode: { type: "boolean" },
      skewCorrection: { type: "boolean", description: "false: ignore sentAt for this source." },
    },
    ["id"],
  ),
  run: (a, c) => {
    const { orgId: _o, id: _i, confirm: _c, ...body } = a;
    return mgmt(c, `/sources/${enc(str(a, "id"))}?${orgQuery(orgOf(a, c))}`, {
      method: "PATCH",
      ...json(body),
    });
  },
};
