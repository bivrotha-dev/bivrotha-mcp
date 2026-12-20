import { enc, mgmt, obj, opt, orgOf, orgQuery, S } from "./_lib.ts";
import type { Tool } from "./_types.ts";

/** Group: recommendations. RC-49: the state of a bulk recommend run, or the org's latest runs. */
export const tool: Tool = {
  name: "recommend_bulk_status",
  access: "read",
  toolset: "analytics",
  op: "GET /recommend/bulk/{id}",
  description:
    "Read a bulk recommendation run (recommend_bulk_create): one by runId, else the latest runs. status is queued, running, done, failed or cancelled; total, done (rows written, each one lookup) and skipped (left out by skipNonPersonal) show progress, and done + skipped reaches total when it finished. A done run has `resultUrl`, a signed link valid 24 hours (every call issues a new one; no credential is needed to download it: use curl --compressed) and `resultExpiresAt` (7 days after the run ended). pushedAt is set once a destination connection has every file.",
  inputSchema: obj({
    orgId: S.org,
    runId: { ...S.uuid, description: "Omit to list the latest runs (without result links)" },
  }),
  run: (a, c) => {
    const id = opt(a, "runId");
    return mgmt(c, `/recommend/bulk${id ? `/${enc(id)}` : ""}?${orgQuery(orgOf(a, c))}`);
  },
};
