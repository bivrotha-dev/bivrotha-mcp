import { enc, mgmt, obj, opt, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendation catalog owners (MK-106). */
export const tool: Tool = {
  name: "catalog_owner_list",
  access: "read",
  toolset: "catalog",
  op: "GET /catalogs/owners",
  description:
    "Page the owner (seller) records of a catalog by id: status (active, paused, suspended), rating, attributes and updatedAt. `status` keeps one status (use `suspended` to see who is held back from recommend answers); pass `nextCursor` as `cursor` for the next page. An owner with no record is active. Change records with catalog_owner_put.",
  inputSchema: obj({
    catalog: S.str,
    status: { type: "string", enum: ["active", "paused", "suspended"] },
    cursor: S.str,
    limit: { type: "integer", minimum: 1, maximum: 1000 },
  }),
  run: (a, c) => {
    const q = [`catalog=${enc(opt(a, "catalog") ?? "default")}`];
    for (const k of ["status", "cursor", "limit"]) {
      const v = a[k];
      if (v !== undefined && v !== null) q.push(`${k}=${enc(String(v))}`);
    }
    return mgmt(c, `/catalogs/owners?${q.join("&")}`);
  },
};
