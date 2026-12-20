import { json, mgmt, obj, opt, orgOf, orgQuery, post, S, str } from "./_lib.ts";
import { OUT } from "./_outputs.ts";
import type { Tool } from "./_types.ts";

const ACTIONS = [
  "list",
  "columns",
  "create",
  "update",
  "delete",
  "run",
  "runs",
  "rejects",
  "rotate_token",
];

/** Group: recommendation catalog feeds (docs/integrations/commerce-catalog-feeds, docs/reference/catalog-feed-columns). */
export const tool: Tool = {
  name: "catalog_feeds",
  access: "write",
  toolset: "catalog",
  output: OUT.catalog_feeds,
  description:
    "Pull feeds that fill a recommendation catalog. list (with the lastOkStartedAt of each), columns (the column names a feed is read by), create (catalog, url, format json|csv|product_xml, mode replace|upsert, everyMinutes, fieldMap, headers (request headers such as Authorization, write-only, at most 10), layout single|index (an index url lists up to 1000 part files), alertAfterFailures (failed runs in a row before the catalog_feed_failing alert, default 3), maxDeleteShare (a replace run that would delete more of a catalog of 20 items or more pauses the feed, default 0.5); the hookToken is shown once), update (feedId plus only what changes: url, format, mode, everyMinutes, fieldMap, headers (replaces all), layout, alertAfterFailures, maxDeleteShare, paused (false resumes a paused feed); the id and hook token stay; catalog cannot change), run (feedId; full: true leaves {lastRunAt} empty in a delta url and skips the ETag check so the source sends everything; force: true applies a run the delete guard paused and clears the pause), runs (feedId: the run history, newest first, with bytes, rows upserted, unchanged, deleted and rejected, and the error), rejects (runId from runs or run: the rows a run rejected as {row, itemId, reason}; csv: true answers the whole list as CSV), rotate_token (feedId; the old hook token stops working at once) or delete. A url with {lastRunAt} or {lastRunAtUnix} is a delta feed and needs mode upsert; a row with _deleted true, or a JSON `deleted` array, deletes items.",
  inputSchema: obj(
    {
      orgId: S.org,
      action: { type: "string", enum: ACTIONS },
      feedId: S.uuid,
      catalog: S.str,
      url: { type: "string", description: "https URL; may carry {lastRunAt} or {lastRunAtUnix}" },
      format: { type: "string", enum: ["json", "csv", "product_xml"] },
      mode: { type: "string", enum: ["replace", "upsert"] },
      everyMinutes: { type: "integer", minimum: 5, maximum: 10080 },
      fieldMap: {
        type: "object",
        additionalProperties: { type: "string" },
        description:
          'Item field (or attributes.<name>) to source column, e.g. {"attributes.condition": "g:condition", "owner": "custom_label_0"}',
      },
      headers: {
        type: "object",
        additionalProperties: { type: "string" },
        description:
          'create, update: request headers sent with every fetch, e.g. {"Authorization": "Bearer ..."}; values are never returned (the feed lists headerNames)',
      },
      layout: { type: "string", enum: ["single", "index"] },
      alertAfterFailures: { type: "integer", minimum: 1, maximum: 100 },
      maxDeleteShare: {
        type: ["number", "null"],
        minimum: 0,
        maximum: 1,
        description: "replace mode delete guard (0-1); null on update uses the catalog's limit",
      },
      paused: {
        type: "boolean",
        description: "update: false resumes a paused feed, true pauses it",
      },
      runId: { ...S.uuid, description: "rejects: the run whose rejected rows to list" },
      full: {
        type: "boolean",
        description: "run: ignore {lastRunAt} and the ETag and ask for everything",
      },
      force: {
        type: "boolean",
        description:
          "run: apply a run the delete guard paused, without the guard, and clear the pause",
      },
      csv: { type: "boolean", description: "rejects: answer the whole list as CSV text" },
      confirm: S.confirm,
    },
    ["action"],
  ),
  sensitiveWhen: (a) => a.action === "delete" || a.action === "rotate_token",
  preview: (a) =>
    a.action === "delete"
      ? `Delete feed ${String(a.feedId)}; its items stay in the catalog.`
      : `Rotate the hook token of feed ${String(a.feedId)}; the old token stops working at once.`,
  run: (a, c) => {
    const org = orgOf(a, c);
    const q = orgQuery(org);
    const action = str(a, "action");
    const withId = (extra: Record<string, string | undefined> = {}) =>
      orgQuery(org, { id: str(a, "feedId"), ...extra });
    if (action === "list") return mgmt(c, `/catalogs/feeds?${q}`);
    if (action === "columns") return mgmt(c, `/catalogs/feeds/columns?${q}`);
    if (action === "create")
      return mgmt(
        c,
        `/catalogs/feeds?${q}`,
        post({
          catalog: str(a, "catalog"),
          url: str(a, "url"),
          format: str(a, "format"),
          ...(opt(a, "mode") ? { mode: a.mode } : {}),
          ...(a.everyMinutes !== undefined ? { everyMinutes: a.everyMinutes } : {}),
          ...Object.fromEntries(
            ["fieldMap", "headers", "layout", "alertAfterFailures", "maxDeleteShare"]
              .filter((k) => a[k] !== undefined)
              .map((k) => [k, a[k]]),
          ),
        }),
      );
    if (action === "update") {
      const body = Object.fromEntries(
        [
          "url",
          "format",
          "mode",
          "everyMinutes",
          "fieldMap",
          "headers",
          "layout",
          "alertAfterFailures",
          "maxDeleteShare",
          "paused",
        ]
          .filter((k) => a[k] !== undefined)
          .map((k) => [k, a[k]]),
      );
      if (a.catalog !== undefined) body.catalog = a.catalog; // the API answers 422 catalog_immutable
      return mgmt(c, `/catalogs/feeds?${withId()}`, { method: "PATCH", ...json(body) });
    }
    if (action === "delete") return mgmt(c, `/catalogs/feeds?${withId()}`, { method: "DELETE" });
    if (action === "run")
      return mgmt(
        c,
        `/catalogs/feeds/run?${withId({
          ...(a.full === true ? { full: "true" } : {}),
          ...(a.force === true ? { force: "true" } : {}),
        })}`,
        { method: "POST" },
      );
    if (action === "runs") return mgmt(c, `/catalogs/feeds/runs?${withId()}`);
    if (action === "rejects")
      return mgmt(
        c,
        `/catalogs/feeds/runs/rejects?${orgQuery(org, {
          runId: str(a, "runId"),
          ...(a.csv === true ? { format: "csv" } : {}),
        })}`,
      );
    if (action === "rotate_token")
      return mgmt(c, `/catalogs/feeds/rotate-token?${withId()}`, { method: "POST" });
    throw new Error(`action must be one of ${ACTIONS.join(", ")}`);
  },
};
