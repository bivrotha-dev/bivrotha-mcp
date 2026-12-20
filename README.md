# @bivrotha/mcp

[Model Context Protocol](https://modelcontextprotocol.io) server that lets AI agents use Bivrotha, the consent-first customer data platform: look people up, recommend, query analytics, see whether events arrived and why not, and manage audiences, flags, schemas, destinations and keys.

## Hosted: nothing to install

Add `https://mcp.bivrotha.com/mcp` as a remote (Streamable HTTP) server and sign in with Bivrotha in the browser. You can choose read-only access on the consent page.

```bash
claude mcp add --transport http bivrotha https://mcp.bivrotha.com/mcp
```

Narrow a connection in the URL: `?read_only=1`, `?tools=whoami,lookup_profile`, `?org=<orgId>`.

## Local (stdio)

```json
{
  "mcpServers": {
    "bivrotha": {
      "command": "npx",
      "args": ["-y", "@bivrotha/mcp"],
      "env": {
        "BIVROTHA_TOKEN": "bvpat_...",
        "BIVROTHA_ORG": "<orgId>",
        "BIVROTHA_API_KEY": "bvk_...",
        "BIVROTHA_PROPERTY_ID": "<propertyId>"
      }
    }
  }
}
```

| Variable                                   | Meaning                                                                                                                                                                                 |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `BIVROTHA_TOKEN`                           | Management bearer token (optional after `bivrotha login`: the CLI profile and keychain are reused). Prefer an agent token: `POST /api/v1/agents/tokens` (read-only and sandbox options) |
| `BIVROTHA_ORG`                             | Default `orgId` for every tool                                                                                                                                                          |
| `BIVROTHA_API_KEY`, `BIVROTHA_PROPERTY_ID` | Edge server key and property: enable `send_test_event`, `get_features` and the doctor round trip                                                                                        |
| `BIVROTHA_MCP_READ_ONLY=1`                 | Only read tools are listed and callable                                                                                                                                                 |
| `BIVROTHA_MCP_TOOLS=a,b`                   | Tool allowlist                                                                                                                                                                          |
| `BIVROTHA_MCP_TOOLSETS=debug,config`       | Serve only these toolsets, and `core` (always); unset = all                                                                                                                             |
| `BIVROTHA_GROUP_TOKEN`                     | A store token (`g1.`): group mode, see below. The other credentials are ignored                                                                                                         |
| `BIVROTHA_API_URL`, `BIVROTHA_EDGE_URL`    | Override `https://app.bivrotha.com` and `https://edge.bivrotha.com`                                                                                                                     |

`npx @bivrotha/mcp --version` prints the version; `--postman openapi.json` turns the OpenAPI document into a Postman collection.

## Tools

Start with `whoami`; run `doctor` when something does not work.

- **Orientation**: `whoami`, `doctor` (with the known issues that affect this setup), `known_issues` (open limits and their workarounds; no token needed), `sdk_status` (which SDKs and packages are published and how to install them; no token needed), `report_docs_problem` (report a wrong or missing docs page or package README; no token and no GitHub account needed), `list_orgs`, `billing_summary`, `billing_usage` (one meter by property, key, route, environment, day or label), `get_billing_identity`, `list_invoices`, `list_properties`, `register_property`, `update_property`, `set_property_write_proof` (what public-key writes must prove: Origin, or a visitor token; and whether the image pixel accepts no Origin), `update_org` (legal name, jurisdictions and the notice contacts Bivrotha emails)
- **People**: `lookup_profile` (`include`, `keys`, `explain`), `list_wearers`, `put_wearer`, `delete_wearer` (named sub-profiles with their own sizes), `get_group`, `put_group`, `list_groups`, `delete_group`, `get_event_policy`, `set_event_policy`, `get_features` (edge),
  `profile_changes` (edge), `set_traits` (edge: plain values and the operators `setOnce`, `inc`, `append`, `remove`, `unset`; `trait_history` and `lookup_profile` with `explain` say who set each trait), `alias_identity` (edge, confirmation), `alias_identities_batch` (edge, confirmation unless `dryRun`), `recommend`, `consent_status`, `get_tombstone`, `erase_subject` (confirmation; `scope: property` with `propertyId` erases one property only), `get_readiness`, `lift_tombstone` (confirmation), `list_identity_contacts`, `remove_identity_contact` (confirmation),
  `get_consent_settings`, `set_consent_settings` (`cmp`: the org's consent platform),
  `get_preferences` (with `history: true`: who or what set each value), `set_preferences`,
  `set_preferences_batch` (up to 1000 people, each row with its own result and an optional original time `setAt`),
  `clear_preferences` (stated by default; `source`: stated, inferred, network or all)
- **Lookalikes**: `lookalike_query` (what visitors like this one went on to do, from context alone for a first visit),
  `lookalike_score` (edge: one visitor's `{score, percentile}` against a seed),
  `lookalike_seeds` (list, add, remove), `lookalike_backtest` (run, show)
- **Recommendation quality**: `recommend_strategies` (model cards: live and offline quality per `catalog`),
  `recommend_evaluation_start` (replay a slot configuration against the current one offline: `slot`, `config`, `baseline`, `days`, `k`),
  `recommend_evaluation_get` (one evaluation by `evaluationId`, or the latest 50)
- **Catalog feeds**: `catalog_feeds` (list, columns, create, update in place, run with `full`, rotate_token, delete; rotate_token and delete need `confirm: true`)
- **Aspects**: `search_aspects` (ranked, explained search for a word, phrase or sentence: `q`, `limit`, `domain`, `sensitivity`; start here), `list_aspects` (`search`, `domain`, `sensitivity`, `type`, `sources`, `purposes`, `pii`, `explicitConsent`, `overridden`, `enabled`, `fields`, `compact`, `relations`, `sort`, `cursor`, `all`), `get_aspect` (value schema, range, in/out relations with weight and origin, and the graph, `depth` 1 or 2, `types`, `minWeight`),
  `list_aspect_types` (the closed list of value types with JSON Schema and example), `list_aspect_changes` (what each release of the map changed: `since`, `change`, `affected`, `all`), `list_taxonomy`, `propose_taxonomy_nodes` (up to 500 nodes, reviewed by the platform owner in 5 business days), `list_taxonomy_proposals`, `override_aspect`, `clear_aspect_override`
- **Privacy**: `retention_preview` (dry run of an event retention policy: how many stored events it would delete on the next hourly run; writes nothing), `retention_stores_get` (how long every store keeps its data: default, range, your setting), `retention_stores_set` (one store's days, or `null` for its default; needs confirmation)
- **Paging**: `list_all` pages any management list (`path`, `query` with `sort`/`search`/`filter[field]`, `cursor`, or `all: true` up to `maxItems`, default 1000)
- **Events**: `send_test_event` (edge), `event_fate` (edge), `recent_events`, `explain_event`
- **Schemas**: `list_schemas`, `put_schema`, `list_schema_settings`, `put_schema_settings` (also the fields that describe an item, `subjectMatter`, and `interestSignal` per event and role)
- **Sensitive terms**: `get_sensitive_terms` (the list the scanner uses, with its version, languages and strengths; public)
- **Dry runs**: every write and sensitive tool takes `dryRun: true` and returns the diff, what the write needs and the audit events without changing anything or asking for confirmation (the API must report `capabilities.dryRun`; the answer must carry `Preference-Applied: dry-run`); `delete_events` and `event_exclude` keep their own `dryRun`, which counts
- **Stored events**: `delete_events` (a real deletion needs confirmation; `dryRun` counts), `refund_event`, `list_refunds`, `revenue_report`
- **Audiences**: `list_audiences`, `preview_audience`, `create_audience`, `create_audience_from_report` (the people in one cell of a report), `update_audience`, `draft_audience`, `list_audience_drafts`
- **Analytics**: `query_analytics` (`series`, `funnel`, `time_to_convert`, `usage`, `subscriptions`; `unit` counts groups or items), `search_gaps` (unmet demand), `compare_groups` (two groups side by side), `explain_change` (why a number changed), `draft_report` (a report from a plain-language description)
- **Flags**: `list_flags`, `save_flag`
- **Catalog items**: `list_catalog_items`, `upsert_catalog_items`, `patch_catalog_items` (change fields in place), `import_catalog_items` (file import, confirmation for replace) and `get_catalog_import`, `replace_catalog_items` (whole-catalog swap, needs confirmation), `put_catalog` (declare the item vector space)
- **Destinations**: `list_destinations`, `create_destination`, `update_destination`, `test_destination`
- **Keys**: `list_keys`, `create_key`, `rotate_key`, `revoke_key`
- **Sources**: `list_sources`, `create_source` (server or public), `update_source`, `source_stats` (outcomes, hourly series, groups by event, reason or SDK version), `rotate_source`, `delete_source` (rotate and delete need confirmation)
- **Native apps**: `property_app_clients_set` (register apps, set the write mode; a prod property needs confirmation)
- **Credentials**: `webhook_rotate_secret` (needs confirmation), `visitor_token_revoke` (revoke every visitor token of one anonymous id)

Errors an agent can act on come back as one line first: `plan_upgrade_required: <feature> needs the <plan> plan` (402),
`server_only: ...` / `forbidden: ...` (403) and `invalid_cursor: ...` (list again without the cursor).

Changes to sharing, consent, destinations and keys return `confirmationRequired` first, with a single-use `confirmationToken`, and run only when called again with that token after the user agrees. Tools carry `readOnlyHint` / `destructiveHint` annotations. See [Confirmation](#confirmation-elicitation-and-tested-clients).

Full guide: https://bivrotha.com/md/ai-agents.md · Agent docs index: https://bivrotha.com/llms.txt

| Variable                                   | Needed for                        | Default                     |
| ------------------------------------------ | --------------------------------- | --------------------------- |
| `BIVROTHA_TOKEN`                           | management tools                  |                             |
| `BIVROTHA_API_KEY`, `BIVROTHA_PROPERTY_ID` | `send_test_event`, `get_features` |                             |
| `BIVROTHA_API_URL`                         |                                   | `https://app.bivrotha.com`  |
| `BIVROTHA_EDGE_URL`                        |                                   | `https://edge.bivrotha.com` |

Give the agent its own short-lived token (`POST /api/v1/tokens` with `expiresInDays`), never your personal one.

A test event that returns 202 is only processed if your organization's member policy and a consent receipt allow it ([purposes](https://bivrotha.com/docs/concepts/purposes)).

## Toolsets

Every tool is in one toolset: `core`, `people`, `events`, `debug`, `config`, `analytics`, `audiences`, `catalog`, `keys` or `billing`. A connection serves all of them by default; narrow it with `BIVROTHA_MCP_TOOLSETS=debug,config` (hosted: `?toolsets=debug,config` on the URL). `core` (`whoami`, `doctor`, `list_orgs`, `list_all`, `search_docs`) is always served, an unknown name is an error that lists the valid ones, and `initialize` says which toolsets are served. `BIVROTHA_MCP_TOOLSETS=debug` serves fewer than 15 tools: `get_request`, `list_requests`, `data_health`, `debug_traces`, `event_fate`, `explain_event`, `recent_events`, `explain_code`, `known_issues` and the core ones. The other new tools: `config_state`, `config_plan` (what a change would need approved), `list_connectors`, `connector_catalog`, `list_webhooks`, `webhook_deliveries`, `test_webhook`, `start_experiment`, `stop_experiment`, `journey_dry_run`, `journey_stats`, `test_transformation`, `list_dsr`, `get_dsr`, `create_dsr` and `search_docs`.

## Group mode: one store

A platform can hand its seller's agent an MCP server that sees one store and nothing else. Mint a store token with `POST /v1/group-tokens` (`mint_group_token`; scopes `group:read`, `group:relationship`, `group:audiences`, `group:analytics`, `group:recommend`; 60 s up to the organisation's ceiling, default 900 s) and give the agent `BIVROTHA_GROUP_TOKEN=g1....` (hosted: `Authorization: Bearer g1....` on the `/mcp` URL).

Group mode is exclusive. `BIVROTHA_TOKEN`, `BIVROTHA_API_KEY`, `BIVROTHA_PROPERTY_ID` and `BIVROTHA_ORG` are ignored and never sent, so a misconfigured server cannot fall back to organisation-wide tools. Only tools marked `group` are listed, and only the ones whose scope the token holds; calling any other tool by name answers `unknown tool`. The store is read once from `GET /v1/group-tokens/me` and filled into every path: a `group` argument is ignored. The group routes are not feature-detected from `GET /v1/limits`: the edge that accepts the token at `GET /v1/group-tokens/me` is the release that serves them, and until it does the connection lists no tools.

| Tool | Route | Scope |
| --- | --- | --- |
| `search_gaps` | next release |
| `whoami` | the token itself: store, scopes, expiry | any |
| `get_store` | `GET /v1/groups/{group}` | `group:read` |
| `get_customer_relationship`, `lookup_customer_relationships` | `GET .../subjects/{subject}`, `POST .../subjects/lookup` | `group:relationship` |
| `list_store_audiences`, `store_audience_members`, `store_audience_membership` | `GET .../audiences`, `.../{id}/members`, `.../{id}/membership/{subject}` | `group:audiences` |
| `query_store_analytics`, `store_analytics_series`, `store_analytics_breakdown`, `store_analytics_funnel`, `store_analytics_retention` | `POST .../analytics/query`, `GET .../analytics/{kind}` | `group:analytics` |
| `recommend_in_store` | `POST /v1/recommend` (the edge limits it to the store's own items) | `group:recommend` |

Small counts arrive banded (under the organisation's minimum a count is `null`), an answer about too few people is `insufficientData`, and a token that has expired (or was revoked) answers "the store token expired; ask the platform for a new one": tokens are short-lived, so a long session needs the platform to mint a new one (and restart the server, or proxy the hosted URL and re-mint).

## Typed results

`tools/list` gives every tool an `outputSchema`; `tools/call` answers with the JSON as text and the same value as `structuredContent` (an array becomes `{"items": [...]}`). Schemas of tools that call one route come from the OpenAPI documents (`src/outputs.generated.ts`, written by `tools/sdk-gen/mcp-outputs.mjs`); tools that compose calls have their own. Annotations: `readOnlyHint` for read tools, `destructiveHint` only for a tool that deletes or overwrites, `openWorldHint` for a tool that reaches a system outside the platform, `idempotentHint` for the PUT-style tools.

## Docs as resources and prompts

`resources/list` returns one `bivrotha://docs/<slug>` per page of `<apiUrl>/llms.txt`, `resources/templates/list` the template `bivrotha://docs/{slug}`, and `resources/read` the page as Markdown from `<apiUrl>/md/<slug>.md`; the server keeps no copy of the docs. `prompts/list` and `prompts/get` serve `integrate_web_app` (`framework`), `integrate_server` (`language`), `debug_missing_event` (`eventId`, `eventName`, `subject`), `build_audience` (`goal`), `review_consent_setup` and `rotate_key_safely` (`keyId`).

## Documentation

- [AI agents guide](https://bivrotha.com/docs/ai-agents)
- [Purposes and consent](https://bivrotha.com/docs/concepts/purposes)
- [Management API reference](https://bivrotha.com/docs/management-api)
- [Known issues](https://bivrotha.com/docs/known-issues)
- Changelog: https://bivrotha.com/docs/changelog

## License

Apache-2.0.

This repository is a read-only mirror of the package in the Bivrotha monorepo. Open issues [here](https://github.com/bivrotha-dev/bivrotha-mcp/issues/new?template=sdk.yml); changes land upstream and sync automatically.

## Confirmation, elicitation and tested clients

A sensitive call (sharing, consent, destinations, keys, and any call that carries `confirm: true`) never runs because the model said so. A bare `confirm: true` is refused: the model can set it itself. A call is confirmed by one of two things the model cannot make up:

1. **The user answers through the client (elicitation).** When the client declares the `elicitation` capability on `initialize`, the server sends `elicitation/create` with the change as the message and one boolean, `approve`. `accept` with `approve: true` runs the tool; `decline`, `cancel` or `approve: false` ends the call with `Declined by the user.`. No answer within 120 seconds, or a failed request, falls back to the token. This works on stdio (the request goes out on stdout, the answer comes in on stdin) and on the hosted endpoint (an event stream on a signed `Mcp-Session-Id`).
2. **A confirmation token (every client).** The first call returns `confirmationRequired` with `confirmationToken` (`bvc_` and 32 hex characters, valid 5 minutes). Call again with the same arguments plus that token. It is single use and bound to the tool and the arguments; a wrong or reused token answers `confirmation_token_invalid`, an old one `confirmation_token_expired`, changed arguments `confirmation_arguments_changed`.

An organization's approval policy adds a third gate: with `requireApproval` on, a write to a sensitive kind answers `{"approvalRequired": true, "approvalId": "…"}` and changes nothing until a second member approves it (dashboard, or `POST /config/approvals/{id}`); call the tool again afterwards. Key create, rotate and revoke join the sensitive kinds when the organization adds `keys` to `sensitiveKinds`.

`test/client-smoke.mjs` is a minimal Streamable HTTP client that checks all of this against an endpoint (initialize with and without the capability, `tools/list`, a read tool, a sensitive tool by token and by elicitation) and prints a row for the tested-clients table of the [AI agents guide](https://bivrotha.com/md/ai-agents.md). The same code (`canonicalJson`, `canonicalHash`, `sha256Hex`) is exported for hashing a plan the way the CLI's `planDigest` does.

## Tools by release

The release that added each tool; `tools/list` publishes it as `annotations.since`. Generated by `node tools/sdk-since.mjs`.

<!-- since:tools:start -->
| Tool | Since |
|---|---|
| `accept_property_move` | next release |
| `account_export_schema` | 0.5.0 |
| `activate_consent_settings_version` | next release |
| `add_audience_members` | next release |
| `add_preference_entries` | next release |
| `add_suppression` | next release |
| `alert_ack` | next release |
| `alert_channel_test` | next release |
| `alert_channel_update` | next release |
| `alert_kinds_list` | next release |
| `alert_rules_get` | next release |
| `alert_rules_set` | next release |
| `alert_snooze` | next release |
| `alerts_list` | next release |
| `alias_identities_batch` | next release |
| `alias_identity` | 0.5.0 |
| `annotations_create` | next release |
| `apply_interest_aliases` | next release |
| `apply_mapping_suggestions` | next release |
| `approve_learned_schema` | next release |
| `archive_experiment` | next release |
| `aspect_coverage` | next release |
| `aspect_domain_override` | next release |
| `aspect_question` | next release |
| `aspect_usage` | next release |
| `attach_audience_destination` | next release |
| `audience_destination_status` | next release |
| `audience_from_template` | next release |
| `audience_history` | next release |
| `audience_overlap` | next release |
| `audience_similar_interests` | next release |
| `backfill_analytics_dimension` | next release |
| `backfill_warehouse_export` | next release |
| `batch` | next release |
| `billing_entitlements` | next release |
| `billing_summary` | 0.5.0 |
| `billing_usage` | next release |
| `bind_audience_destination` | next release |
| `cancel_account_export` | 0.5.0 |
| `cancel_account_import` | next release |
| `catalog_feeds` | next release |
| `catalog_offer_list` | next release |
| `catalog_offer_put` | next release |
| `catalog_owner_list` | next release |
| `catalog_owner_put` | next release |
| `catalog_slots` | next release |
| `catalog_triggers_get` | next release |
| `catalog_triggers_set` | next release |
| `changelog` | 0.5.0 |
| `check_audience_members` | next release |
| `check_sensitivity` | next release |
| `check_suppression` | next release |
| `claim_sla` | 0.5.0 |
| `clear_aspect_domain` | next release |
| `clear_aspect_override` | 0.5.0 |
| `clear_catalog_vectors` | 0.5.0 |
| `clear_preferences` | 0.5.0 |
| `clear_profile_state_rules` | next release |
| `clear_sandbox` | next release |
| `clear_test_data` | next release |
| `clone_experiment` | next release |
| `clone_property` | next release |
| `compare_groups` | next release |
| `config_drift` | next release |
| `config_plan` | next release |
| `config_state` | next release |
| `connect_destination_session` | next release |
| `connect_webhook_source` | next release |
| `connector_catalog` | next release |
| `connector_source_stats` | next release |
| `connectors_backfill` | next release |
| `connectors_backfill_status` | next release |
| `consent_change_status` | next release |
| `consent_coverage` | 0.5.0 |
| `consent_lookup` | next release |
| `consent_notice_impact` | next release |
| `consent_proof` | next release |
| `consent_status` | 0.5.0 |
| `consent_timeline` | next release |
| `copy_flag` | next release |
| `create_account_export` | 0.5.0 |
| `create_account_import` | next release |
| `create_audience` | 0.5.0 |
| `create_audience_from_report` | next release |
| `create_campaign_link` | next release |
| `create_catalog_entry` | next release |
| `create_destination` | 0.5.0 |
| `create_dsr` | next release |
| `create_function_destination` | next release |
| `create_journey` | next release |
| `create_key` | 0.5.0 |
| `create_prediction` | next release |
| `create_pull_source` | next release |
| `create_source` | 0.5.0 |
| `create_template_destination` | next release |
| `data_health` | next release |
| `debug_traces` | next release |
| `decide_dsr` | next release |
| `decide_group_proposal` | next release |
| `decide_rights_case` | next release |
| `delete_audience` | next release |
| `delete_catalog_items` | next release |
| `delete_computed_trait` | next release |
| `delete_custom_aspect` | next release |
| `delete_events` | 0.5.0 |
| `delete_explain_templates` | 0.5.0 |
| `delete_group` | 0.5.0 |
| `delete_identity_relation` | next release |
| `delete_preference_definition` | next release |
| `delete_profile_fixture` | next release |
| `delete_property` | next release |
| `delete_pull_source` | next release |
| `delete_refund` | next release |
| `delete_risk_flag_key` | next release |
| `delete_sandbox` | next release |
| `delete_source` | 0.5.0 |
| `delete_standing_query` | next release |
| `delete_unit` | next release |
| `delete_wearer` | next release |
| `delivery_log` | next release |
| `delivery_log_stats` | next release |
| `destination_data_flow` | next release |
| `destination_health` | next release |
| `destination_stats` | 0.5.0 |
| `discard_events` | next release |
| `disconnect_destination_oauth` | next release |
| `doctor` | 0.5.0 |
| `draft_audience` | 0.5.0 |
| `draft_report` | next release |
| `dry_run_event` | 0.5.0 |
| `dsr_bulk` | next release |
| `dsr_bulk_status` | next release |
| `dsr_export_link` | next release |
| `dsr_jurisdictions` | next release |
| `edge_limits` | next release |
| `enrol_in_journey` | next release |
| `erase_catalog_owner` | next release |
| `erase_group` | next release |
| `erase_subject` | next release |
| `estimate_cost` | next release |
| `evaluate_flag` | 0.5.0 |
| `event_exclude` | 0.5.0 |
| `event_fate` | 0.5.0 |
| `event_id_from` | next release |
| `events_counts` | next release |
| `events_restore` | next release |
| `experiment_results` | next release |
| `explain_audience_membership` | next release |
| `explain_change` | next release |
| `explain_code` | next release |
| `explain_event` | 0.5.0 |
| `export_audience` | next release |
| `export_catalog_owner` | next release |
| `export_group` | next release |
| `export_profiles` | next release |
| `extend_dsr` | next release |
| `find_by_labels` | 0.5.0 |
| `flag_history` | next release |
| `flag_stats` | next release |
| `get_account_export` | 0.5.0 |
| `get_account_import` | next release |
| `get_analytics_dimensions` | next release |
| `get_aspect` | 0.5.0 |
| `get_attribution_settings` | next release |
| `get_billing_identity` | 0.5.0 |
| `get_billing_limits` | next release |
| `get_billing_portal` | next release |
| `get_catalog_complements` | next release |
| `get_catalog_import` | next release |
| `get_catalog_sensitivity` | next release |
| `get_catalog_stats` | next release |
| `get_catalog_triggers` | next release |
| `get_computed_trait` | next release |
| `get_consent_keys` | 0.5.0 |
| `get_consent_settings` | 0.5.0 |
| `get_conversions` | next release |
| `get_customer_relationship` | next release |
| `get_destination_delivery` | 0.5.0 |
| `get_destination_job` | next release |
| `get_dsr` | next release |
| `get_event_fates` | 0.5.0 |
| `get_event_policy` | 0.5.0 |
| `get_explain_templates` | 0.5.0 |
| `get_features` | 0.5.0 |
| `get_group` | 0.5.0 |
| `get_group_benchmark` | next release |
| `get_group_preferences` | 0.5.0 |
| `get_group_subject` | next release |
| `get_group_token_policy` | next release |
| `get_interest_alias_apply` | next release |
| `get_interest_settings` | next release |
| `get_job` | 0.5.0 |
| `get_journey_settings` | next release |
| `get_labels` | 0.5.0 |
| `get_limits` | next release |
| `get_org_limits` | next release |
| `get_org_policy` | next release |
| `get_outbound_addresses` | next release |
| `get_prediction` | next release |
| `get_prediction_score` | next release |
| `get_preferences` | 0.5.0 |
| `get_probe_windows` | 0.5.0 |
| `get_profile_change_settings` | next release |
| `get_profile_context` | next release |
| `get_profile_panel` | next release |
| `get_profile_panel_layout` | next release |
| `get_profile_state_rules` | next release |
| `get_property_job` | next release |
| `get_property_region_move` | next release |
| `get_property_reset_job` | next release |
| `get_readiness` | next release |
| `get_recommend_settings` | 0.5.0 |
| `get_request` | next release |
| `get_rights_policy` | next release |
| `get_schema_bundle` | next release |
| `get_score_value` | next release |
| `get_sensitive_terms` | 0.5.0 |
| `get_size_conversions` | next release |
| `get_sla` | 0.5.0 |
| `get_slo_history` | 0.5.0 |
| `get_store` | next release |
| `get_support_info` | next release |
| `get_support_ticket` | next release |
| `get_tombstone` | 0.5.0 |
| `get_unknown_items` | next release |
| `get_unmapped_categories` | next release |
| `get_usage_export` | next release |
| `get_vault_key` | next release |
| `get_webhook_delivery` | next release |
| `gmv_report` | next release |
| `group_trait_history` | next release |
| `identity_debug` | next release |
| `import_cancel` | next release |
| `import_catalog_items` | next release |
| `import_create` | next release |
| `import_delete` | next release |
| `import_events` | next release |
| `import_get` | next release |
| `import_list` | next release |
| `import_resume` | next release |
| `import_status` | next release |
| `install_computed_trait_set` | next release |
| `install_vocabulary` | 0.5.0 |
| `integrations_status` | next release |
| `journey_activate` | next release |
| `journey_dry_run` | next release |
| `journey_holdout_stats` | next release |
| `journey_stats` | next release |
| `journey_test_send` | next release |
| `journey_test_send_state` | next release |
| `journey_version` | next release |
| `journey_versions` | next release |
| `known_issues` | 0.5.0 |
| `legal_processing_record` | next release |
| `license_activate` | next release |
| `license_deliveries` | next release |
| `license_export` | next release |
| `license_insight` | next release |
| `lift_tombstone` | 0.5.0 |
| `list_account_exports` | 0.5.0 |
| `list_account_imports` | next release |
| `list_all` | 0.5.0 |
| `list_analytics_dimensions` | next release |
| `list_approvals` | next release |
| `list_aspect_changes` | 0.5.0 |
| `list_aspect_collisions` | next release |
| `list_aspect_mappings` | next release |
| `list_aspect_types` | next release |
| `list_aspects` | 0.5.0 |
| `list_attribution_codes` | next release |
| `list_audience_drafts` | 0.5.0 |
| `list_audience_members` | next release |
| `list_audience_templates` | next release |
| `list_audience_versions` | next release |
| `list_audiences` | 0.5.0 |
| `list_audit` | next release |
| `list_audit_actions` | next release |
| `list_audit_streams` | next release |
| `list_campaign_links` | next release |
| `list_catalog_actions` | next release |
| `list_catalog_changes` | next release |
| `list_catalog_items` | 0.5.0 |
| `list_computed_trait_sets` | next release |
| `list_computed_traits` | next release |
| `list_connectors` | next release |
| `list_consent_region_groups` | next release |
| `list_consent_settings_versions` | next release |
| `list_consent_subjects` | next release |
| `list_dashboard_embeds` | next release |
| `list_deprecations` | 0.5.0 |
| `list_destinations` | 0.5.0 |
| `list_dsr` | next release |
| `list_event_deletions` | next release |
| `list_events` | 0.5.0 |
| `list_export_contracts` | next release |
| `list_export_schemas` | 0.5.0 |
| `list_flags` | 0.5.0 |
| `list_frozen_profiles` | next release |
| `list_group_proposals` | next release |
| `list_groups` | 0.5.0 |
| `list_held_events` | next release |
| `list_hostnames` | next release |
| `list_identity_conflicts` | next release |
| `list_identity_contacts` | 0.5.0 |
| `list_identity_kinds` | 0.5.0 |
| `list_identity_merges` | next release |
| `list_identity_relations` | next release |
| `list_interest_aliases` | 0.5.0 |
| `list_invoices` | 0.5.0 |
| `list_jobs` | 0.5.0 |
| `list_journey_enrolments` | next release |
| `list_journey_templates` | next release |
| `list_journeys` | next release |
| `list_keys` | 0.5.0 |
| `list_learned_schemas` | next release |
| `list_limit_increase_requests` | next release |
| `list_member_tokens` | next release |
| `list_milestones` | next release |
| `list_orgs` | 0.5.0 |
| `list_predictions` | next release |
| `list_preference_definitions` | next release |
| `list_preference_topics` | 0.5.0 |
| `list_profile_addresses` | next release |
| `list_profile_changes` | next release |
| `list_properties` | 0.5.0 |
| `list_pull_runs` | next release |
| `list_pull_sources` | next release |
| `list_push_tokens` | next release |
| `list_refunds` | 0.5.0 |
| `list_requests` | next release |
| `list_risk_flag_keys` | next release |
| `list_sandboxes` | next release |
| `list_schema_settings` | 0.5.0 |
| `list_schemas` | 0.5.0 |
| `list_scores` | next release |
| `list_sdk_versions` | next release |
| `list_sender_domains` | next release |
| `list_sensitive_terms` | next release |
| `list_sources` | 0.5.0 |
| `list_standing_queries` | next release |
| `list_store_audiences` | next release |
| `list_support_tickets` | next release |
| `list_suppressions` | next release |
| `list_taxonomy` | next release |
| `list_taxonomy_proposals` | next release |
| `list_teams` | next release |
| `list_touch_types` | next release |
| `list_units` | next release |
| `list_versions` | 0.5.0 |
| `list_warehouse_export_backfills` | next release |
| `list_wearers` | next release |
| `list_webhook_event_types` | 0.5.0 |
| `list_webhook_events` | next release |
| `list_webhooks` | next release |
| `listing_licenses` | next release |
| `log_drain_create` | next release |
| `log_drain_delete` | next release |
| `log_drain_test` | next release |
| `log_drain_update` | next release |
| `log_drains_list` | next release |
| `lookalike_backtest` | 0.5.0 |
| `lookalike_budget` | next release |
| `lookalike_index` | next release |
| `lookalike_item_audience` | next release |
| `lookalike_query` | 0.5.0 |
| `lookalike_score` | 0.5.0 |
| `lookalike_seeds` | 0.5.0 |
| `lookalike_url_map` | next release |
| `lookup_customer_relationships` | next release |
| `lookup_group_subjects` | next release |
| `lookup_profile` | 0.5.0 |
| `lookup_profiles` | next release |
| `lookup_profiles_at` | next release |
| `map_aspect` | next release |
| `mapping_coverage` | next release |
| `mapping_values_put` | next release |
| `mappings_unmapped` | next release |
| `market_ledger` | next release |
| `market_statements` | next release |
| `metrics_get` | next release |
| `mint_embed_token` | next release |
| `mint_group_token` | next release |
| `monitor_create` | next release |
| `move_property` | next release |
| `move_property_region` | next release |
| `mrr_report` | next release |
| `network_agreement_status` | next release |
| `network_benchmarks` | next release |
| `network_contributions` | next release |
| `network_ledger` | next release |
| `network_metrics` | next release |
| `network_received` | next release |
| `network_report` | next release |
| `network_reports` | next release |
| `network_status` | 0.5.0 |
| `next_questions` | next release |
| `normalize_interest_values` | 0.5.0 |
| `operator_access_approve` | next release |
| `operator_access_deny` | next release |
| `operator_access_list` | next release |
| `operator_access_revoke` | next release |
| `override_aspect` | 0.5.0 |
| `patch_catalog_items` | next release |
| `patch_consent_settings` | next release |
| `pause_experiment` | next release |
| `prediction_score_history` | next release |
| `prediction_scores` | next release |
| `preference_definitions` | next release |
| `preview_audience` | 0.5.0 |
| `preview_catalog_mapping` | next release |
| `preview_computed_trait` | next release |
| `preview_destination` | next release |
| `preview_explain_template` | 0.5.0 |
| `preview_function` | next release |
| `preview_identity_rules` | next release |
| `preview_plan_change` | next release |
| `preview_warehouse_model` | 0.5.0 |
| `profile_change_settings` | next release |
| `profile_changes` | 0.5.0 |
| `profile_journeys` | next release |
| `profile_why_not` | next release |
| `promote_property` | next release |
| `property_app_clients_set` | next release |
| `property_group_create` | next release |
| `property_group_delete` | next release |
| `property_group_update` | next release |
| `property_groups_list` | next release |
| `propose_aspect_change` | next release |
| `propose_taxonomy_nodes` | next release |
| `purge_property` | next release |
| `put_analytics_dimensions` | next release |
| `put_attribution_codes` | next release |
| `put_attribution_settings` | next release |
| `put_catalog` | 0.5.0 |
| `put_catalog_signals` | next release |
| `put_computed_trait` | next release |
| `put_consent_keys` | 0.5.0 |
| `put_conversions` | next release |
| `put_custom_aspect` | next release |
| `put_group` | 0.5.0 |
| `put_group_benchmark` | next release |
| `put_group_subject_traits` | next release |
| `put_group_token_policy` | next release |
| `put_groups_batch` | next release |
| `put_identity_kind` | 0.5.0 |
| `put_identity_relation` | next release |
| `put_prediction_scores` | next release |
| `put_preference_definition` | next release |
| `put_profile_fixture` | next release |
| `put_profile_state_rules` | next release |
| `put_rights_policy` | next release |
| `put_risk_flag_key` | next release |
| `put_schema` | 0.5.0 |
| `put_schema_settings` | 0.5.0 |
| `put_score` | next release |
| `put_standing_query` | next release |
| `put_touch_type` | next release |
| `put_wearer` | next release |
| `query_analytics` | 0.5.0 |
| `query_store_analytics` | next release |
| `reapply_identity_rules` | next release |
| `recent_events` | 0.5.0 |
| `recommend` | 0.5.0 |
| `recommend_batch` | next release |
| `recommend_bulk_create` | next release |
| `recommend_bulk_status` | next release |
| `recommend_catalog` | next release |
| `recommend_demand` | next release |
| `recommend_evaluation_get` | next release |
| `recommend_evaluation_start` | next release |
| `recommend_exposure_report` | next release |
| `recommend_in_store` | next release |
| `recommend_monitors` | next release |
| `recommend_query` | next release |
| `recommend_report` | next release |
| `recommend_strategies` | next release |
| `record_fixture` | next release |
| `redeliver_webhook` | 0.5.0 |
| `redeliver_webhook_deliveries` | next release |
| `refund_event` | 0.5.0 |
| `region_migration_report` | next release |
| `region_move_plan` | next release |
| `region_move_status` | next release |
| `register_property` | 0.5.0 |
| `rekey_group` | next release |
| `rekey_identity` | next release |
| `release_quarantined_events` | next release |
| `remap_catalog` | next release |
| `remove_audience_members` | next release |
| `remove_from_journey` | next release |
| `remove_identity_contact` | 0.5.0 |
| `remove_interest_alias` | next release |
| `remove_preference_entries` | next release |
| `remove_profile_address` | next release |
| `remove_suppression` | next release |
| `remove_trait` | next release |
| `replace_catalog_items` | 0.5.0 |
| `replace_event` | next release |
| `replay_audit_stream` | next release |
| `replay_destination` | next release |
| `replay_events` | next release |
| `replay_transformation_failures` | next release |
| `replay_webhooks` | 0.5.0 |
| `report_docs_problem` | next release |
| `report_problem` | next release |
| `request_limit_increase` | next release |
| `requests_search` | next release |
| `requests_stats` | next release |
| `reset_property` | next release |
| `reset_sandbox` | next release |
| `reset_warehouse_export` | next release |
| `resolve_consent_policy` | next release |
| `restore_property` | next release |
| `resume_destination` | next release |
| `resume_experiment` | next release |
| `retention_preview` | 0.5.0 |
| `retention_stores_get` | 0.5.0 |
| `retention_stores_set` | 0.5.0 |
| `retire_prediction` | next release |
| `retract_event` | next release |
| `revenue_report` | 0.5.0 |
| `revenue_streams` | next release |
| `revert_version` | 0.5.0 |
| `review_identity` | next release |
| `revoke_key` | 0.5.0 |
| `rollback_audience` | next release |
| `rotate_destination_secret` | next release |
| `rotate_key` | 0.5.0 |
| `rotate_source` | 0.5.0 |
| `run_collaboration` | next release |
| `run_pull_source` | next release |
| `sandbox_status` | next release |
| `save_flag` | 0.5.0 |
| `schema_impact` | next release |
| `schema_violations` | 0.5.0 |
| `score_catalog_items` | next release |
| `sdk_status` | 0.5.0 |
| `search_aspects` | next release |
| `search_docs` | next release |
| `search_gaps` | next release |
| `seasonality` | next release |
| `seed_property` | next release |
| `seed_sandbox` | next release |
| `send_test_event` | 0.5.0 |
| `set_analytics_dimensions` | next release |
| `set_aspect_domain` | next release |
| `set_audience_destination_enabled` | next release |
| `set_billing_limits` | next release |
| `set_catalog_availability` | next release |
| `set_catalog_complements` | next release |
| `set_catalog_synonyms` | next release |
| `set_catalog_triggers` | next release |
| `set_category_map` | next release |
| `set_consent` | next release |
| `set_consent_batch` | next release |
| `set_consent_category_map` | 0.5.0 |
| `set_consent_region_group` | next release |
| `set_consent_settings` | 0.5.0 |
| `set_event_policy` | 0.5.0 |
| `set_explain_templates` | 0.5.0 |
| `set_group_preferences` | 0.5.0 |
| `set_identity_rules` | next release |
| `set_interest_alias` | 0.5.0 |
| `set_interest_settings` | next release |
| `set_journey_settings` | next release |
| `set_labels` | 0.5.0 |
| `set_milestones` | next release |
| `set_preference_topics` | 0.5.0 |
| `set_preferences` | 0.5.0 |
| `set_preferences_batch` | 0.5.0 |
| `set_profile_address` | next release |
| `set_profile_change_settings` | next release |
| `set_profile_panel_layout` | next release |
| `set_property_write_proof` | next release |
| `set_recommend_settings` | 0.5.0 |
| `set_risk_flag` | next release |
| `set_traits` | next release |
| `set_traits_bulk` | next release |
| `set_unit` | next release |
| `source_stats` | 0.5.0 |
| `start_destination_oauth` | next release |
| `start_experiment` | next release |
| `status_incident_impact` | next release |
| `status_maintenance` | next release |
| `stop_experiment` | next release |
| `store_analytics_breakdown` | next release |
| `store_analytics_funnel` | next release |
| `store_analytics_retention` | next release |
| `store_analytics_series` | next release |
| `store_audience_members` | next release |
| `store_audience_membership` | next release |
| `suggest_aspects` | next release |
| `suggest_mappings` | next release |
| `suggestions_report` | next release |
| `sync_destination` | next release |
| `test_connector_source` | next release |
| `test_consent_webhook` | 0.5.0 |
| `test_destination` | next release |
| `test_transformation` | next release |
| `test_warehouse_connection` | 0.5.0 |
| `test_webhook` | next release |
| `trait_history` | next release |
| `transformation_failures` | next release |
| `transformation_shadow` | next release |
| `transformation_stats` | next release |
| `trash_list` | next release |
| `unarchive_experiment` | next release |
| `unmap_aspect` | next release |
| `unmerge_identities` | next release |
| `unmerge_identity` | next release |
| `update_audience` | 0.5.0 |
| `update_connector_source` | next release |
| `update_destination` | 0.5.0 |
| `update_key` | 0.5.0 |
| `update_org` | next release |
| `update_prediction` | next release |
| `update_property` | 0.5.0 |
| `update_pull_source` | next release |
| `update_source` | 0.5.0 |
| `upsert_catalog_items` | 0.5.0 |
| `usage_by_group` | next release |
| `verify_integration` | 0.5.0 |
| `visitor_token_revoke` | next release |
| `webhook_deliveries` | next release |
| `webhook_rotate` | next release |
| `webhook_rotate_secret` | next release |
| `whoami` | 0.5.0 |
<!-- since:tools:end -->
