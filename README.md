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
| `BIVROTHA_API_URL`, `BIVROTHA_EDGE_URL`    | Override `https://app.bivrotha.com` and `https://edge.bivrotha.com`                                                                                                                     |

`npx @bivrotha/mcp --version` prints the version; `--postman openapi.json` turns the OpenAPI document into a Postman collection.

## Tools

Start with `whoami`; run `doctor` when something does not work.

- **Orientation**: `whoami`, `doctor` (with the known issues that affect this setup), `known_issues` (open limits and their workarounds; no token needed), `sdk_status` (which SDKs and packages are published and how to install them; no token needed), `report_docs_problem` (report a wrong or missing docs page or package README; no token and no GitHub account needed), `list_orgs`, `billing_summary`, `billing_usage` (one meter by property, key, route, environment, day or label), `get_billing_identity`, `list_invoices`, `list_properties`, `register_property`, `update_property`, `set_property_write_proof` (what public-key writes must prove: Origin, or a visitor token; and whether the image pixel accepts no Origin), `update_org` (legal name, jurisdictions and the notice contacts Bivrotha emails)
- **People**: `lookup_profile` (`include`, `keys`, `explain`), `list_wearers`, `put_wearer`, `delete_wearer` (named sub-profiles with their own sizes), `get_group`, `put_group`, `list_groups`, `delete_group`, `get_event_policy`, `set_event_policy`, `get_features` (edge),
  `profile_changes` (edge), `set_traits` (edge: plain values and the operators `setOnce`, `inc`, `append`, `remove`, `unset`; `trait_history` and `lookup_profile` with `explain` say who set each trait), `alias_identity` (edge, confirmation), `alias_identities_batch` (edge, confirmation unless `dryRun`), `recommend`, `consent_status`, `get_tombstone`, `get_readiness`, `lift_tombstone` (confirmation), `list_identity_contacts`, `remove_identity_contact` (confirmation),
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
- **Audiences**: `list_audiences`, `preview_audience`, `create_audience`, `update_audience`, `draft_audience`, `list_audience_drafts`
- **Analytics**: `query_analytics` (`series`, `funnel`, `usage`)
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
| Tool                                | Since        |
| ----------------------------------- | ------------ |
| `account_export_schema`             | 0.5.0        |
| `activate_consent_settings_version` | 0.5.0        |
| `add_preference_entries`            | 0.5.0        |
| `alias_identities_batch`            | next release |
| `alias_identity`                    | 0.5.0        |
| `batch`                             | 0.5.0        |
| `billing_entitlements`              | 0.5.0        |
| `billing_summary`                   | 0.5.0        |
| `billing_usage`                     | 0.5.0        |
| `bind_audience_destination`         | 0.5.0        |
| `cancel_account_export`             | 0.5.0        |
| `cancel_account_import`             | 0.5.0        |
| `catalog_feeds`                     | next release |
| `catalog_slots`                     | 0.5.0        |
| `changelog`                         | 0.5.0        |
| `claim_sla`                         | 0.5.0        |
| `clear_aspect_override`             | 0.5.0        |
| `clear_catalog_vectors`             | 0.5.0        |
| `clear_preferences`                 | 0.5.0        |
| `clear_profile_state_rules`         | 0.5.0        |
| `clear_test_data`                   | 0.5.0        |
| `connect_destination_session`       | next release |
| `connectors_backfill`               | 0.5.0        |
| `consent_change_status`             | 0.5.0        |
| `consent_coverage`                  | 0.5.0        |
| `consent_status`                    | 0.5.0        |
| `create_account_export`             | 0.5.0        |
| `create_account_import`             | 0.5.0        |
| `create_audience`                   | 0.5.0        |
| `create_destination`                | 0.5.0        |
| `create_key`                        | 0.5.0        |
| `create_source`                     | 0.5.0        |
| `create_template_destination`       | 0.5.0        |
| `delete_custom_aspect`              | 0.5.0        |
| `delete_events`                     | 0.5.0        |
| `delete_group`                      | 0.5.0        |
| `delete_source`                     | 0.5.0        |
| `delete_wearer`                     | 0.5.0        |
| `destination_data_flow`             | next release |
| `destination_health`                | 0.5.0        |
| `destination_stats`                 | 0.5.0        |
| `discard_events`                    | 0.5.0        |
| `doctor`                            | 0.5.0        |
| `draft_audience`                    | 0.5.0        |
| `dry_run_event`                     | 0.5.0        |
| `edge_limits`                       | 0.5.0        |
| `evaluate_flag`                     | 0.5.0        |
| `event_exclude`                     | 0.5.0        |
| `event_fate`                        | 0.5.0        |
| `event_id_from`                     | 0.5.0        |
| `events_counts`                     | 0.5.0        |
| `experiment_results`                | 0.5.0        |
| `explain_code`                      | 0.5.0        |
| `explain_event`                     | 0.5.0        |
| `find_by_labels`                    | 0.5.0        |
| `get_account_export`                | 0.5.0        |
| `get_account_import`                | 0.5.0        |
| `get_aspect`                        | 0.5.0        |
| `get_billing_identity`              | 0.5.0        |
| `get_catalog_import`                | 0.5.0        |
| `get_consent_keys`                  | 0.5.0        |
| `get_consent_settings`              | 0.5.0        |
| `get_destination_delivery`          | 0.5.0        |
| `get_event_fates`                   | 0.5.0        |
| `get_event_policy`                  | 0.5.0        |
| `get_features`                      | 0.5.0        |
| `get_group`                         | 0.5.0        |
| `get_group_preferences`             | 0.5.0        |
| `get_job`                           | 0.5.0        |
| `get_labels`                        | 0.5.0        |
| `get_limits`                        | next release |
| `get_prediction_score`              | 0.5.0        |
| `get_preferences`                   | 0.5.0        |
| `get_probe_windows`                 | 0.5.0        |
| `get_profile_panel`                 | 0.5.0        |
| `get_profile_panel_layout`          | 0.5.0        |
| `get_profile_state_rules`           | 0.5.0        |
| `get_readiness`                     | 0.5.0        |
| `get_recommend_settings`            | 0.5.0        |
| `get_sensitive_terms`               | 0.5.0        |
| `get_sla`                           | 0.5.0        |
| `get_slo_history`                   | 0.5.0        |
| `get_support_info`                  | 0.5.0        |
| `get_tombstone`                     | 0.5.0        |
| `get_vault_key`                     | 0.5.0        |
| `import_catalog_items`              | 0.5.0        |
| `install_vocabulary`                | 0.5.0        |
| `known_issues`                      | 0.5.0        |
| `lift_tombstone`                    | 0.5.0        |
| `list_account_exports`              | 0.5.0        |
| `list_account_imports`              | 0.5.0        |
| `list_all`                          | 0.5.0        |
| `list_aspect_changes`               | 0.5.0        |
| `list_aspect_types`                 | 0.5.0        |
| `list_aspects`                      | 0.5.0        |
| `list_audience_drafts`              | 0.5.0        |
| `list_audiences`                    | 0.5.0        |
| `list_audit`                        | 0.5.0        |
| `list_audit_actions`                | 0.5.0        |
| `list_catalog_items`                | 0.5.0        |
| `list_consent_region_groups`        | 0.5.0        |
| `list_consent_settings_versions`    | 0.5.0        |
| `list_consent_subjects`             | 0.5.0        |
| `list_deprecations`                 | 0.5.0        |
| `list_destinations`                 | 0.5.0        |
| `list_events`                       | 0.5.0        |
| `list_export_schemas`               | 0.5.0        |
| `list_flags`                        | 0.5.0        |
| `list_groups`                       | 0.5.0        |
| `list_held_events`                  | 0.5.0        |
| `list_identity_contacts`            | 0.5.0        |
| `list_identity_kinds`               | 0.5.0        |
| `list_interest_aliases`             | 0.5.0        |
| `list_invoices`                     | 0.5.0        |
| `list_jobs`                         | 0.5.0        |
| `list_keys`                         | 0.5.0        |
| `list_limit_increase_requests`      | 0.5.0        |
| `list_milestones`                   | 0.5.0        |
| `list_orgs`                         | 0.5.0        |
| `list_preference_topics`            | 0.5.0        |
| `list_properties`                   | 0.5.0        |
| `list_refunds`                      | 0.5.0        |
| `list_schema_settings`              | 0.5.0        |
| `list_schemas`                      | 0.5.0        |
| `list_sdk_versions`                 | 0.5.0        |
| `list_sources`                      | 0.5.0        |
| `list_support_tickets`              | 0.5.0        |
| `list_taxonomy`                     | 0.5.0        |
| `list_taxonomy_proposals`           | 0.5.0        |
| `list_versions`                     | 0.5.0        |
| `list_wearers`                      | 0.5.0        |
| `list_webhook_event_types`          | 0.5.0        |
| `list_webhook_events`               | 0.5.0        |
| `lookalike_backtest`                | 0.5.0        |
| `lookalike_query`                   | 0.5.0        |
| `lookalike_score`                   | 0.5.0        |
| `lookalike_seeds`                   | 0.5.0        |
| `lookup_profile`                    | 0.5.0        |
| `monitor_create`                    | 0.5.0        |
| `mrr_report`                        | 0.5.0        |
| `network_status`                    | 0.5.0        |
| `normalize_interest_values`         | 0.5.0        |
| `override_aspect`                   | 0.5.0        |
| `patch_catalog_items`               | 0.5.0        |
| `patch_consent_settings`            | 0.5.0        |
| `preference_definitions`            | 0.5.0        |
| `preview_audience`                  | 0.5.0        |
| `preview_destination`               | 0.5.0        |
| `preview_plan_change`               | 0.5.0        |
| `preview_warehouse_model`           | 0.5.0        |
| `profile_changes`                   | 0.5.0        |
| `property_app_clients_set`          | next release |
| `propose_taxonomy_nodes`            | 0.5.0        |
| `put_catalog`                       | 0.5.0        |
| `put_consent_keys`                  | 0.5.0        |
| `put_custom_aspect`                 | 0.5.0        |
| `put_group`                         | 0.5.0        |
| `put_identity_kind`                 | 0.5.0        |
| `put_profile_state_rules`           | 0.5.0        |
| `put_schema`                        | 0.5.0        |
| `put_schema_settings`               | 0.5.0        |
| `put_wearer`                        | 0.5.0        |
| `query_analytics`                   | 0.5.0        |
| `recent_events`                     | 0.5.0        |
| `recommend`                         | 0.5.0        |
| `recommend_catalog`                 | 0.5.0        |
| `recommend_evaluation_get`          | next release |
| `recommend_evaluation_start`        | next release |
| `recommend_monitors`                | 0.5.0        |
| `recommend_query`                   | 0.5.0        |
| `recommend_report`                  | 0.5.0        |
| `recommend_strategies`              | next release |
| `redeliver_webhook`                 | 0.5.0        |
| `refund_event`                      | 0.5.0        |
| `register_property`                 | 0.5.0        |
| `release_quarantined_events`        | 0.5.0        |
| `remove_identity_contact`           | 0.5.0        |
| `remove_preference_entries`         | 0.5.0        |
| `remove_trait`                      | 0.5.0        |
| `replace_catalog_items`             | 0.5.0        |
| `replace_event`                     | 0.5.0        |
| `replay_events`                     | 0.5.0        |
| `replay_transformation_failures`    | 0.5.0        |
| `replay_webhooks`                   | 0.5.0        |
| `report_docs_problem`               | 0.5.0        |
| `report_problem`                    | 0.5.0        |
| `request_limit_increase`            | 0.5.0        |
| `reset_sandbox`                     | 0.5.0        |
| `resolve_consent_policy`            | 0.5.0        |
| `resume_destination`                | 0.5.0        |
| `retention_preview`                 | 0.5.0        |
| `retention_stores_get`              | 0.5.0        |
| `retention_stores_set`              | 0.5.0        |
| `revenue_report`                    | 0.5.0        |
| `revert_version`                    | 0.5.0        |
| `revoke_key`                        | 0.5.0        |
| `rotate_destination_secret`         | 0.5.0        |
| `rotate_key`                        | 0.5.0        |
| `rotate_source`                     | 0.5.0        |
| `sandbox_status`                    | 0.5.0        |
| `save_flag`                         | 0.5.0        |
| `schema_impact`                     | 0.5.0        |
| `schema_violations`                 | 0.5.0        |
| `score_catalog_items`               | 0.5.0        |
| `sdk_status`                        | 0.5.0        |
| `search_aspects`                    | next release |
| `send_test_event`                   | 0.5.0        |
| `set_consent_category_map`          | 0.5.0        |
| `set_consent_region_group`          | 0.5.0        |
| `set_consent_settings`              | 0.5.0        |
| `set_event_policy`                  | 0.5.0        |
| `set_group_preferences`             | 0.5.0        |
| `set_identity_rules`                | 0.5.0        |
| `set_interest_alias`                | 0.5.0        |
| `set_labels`                        | 0.5.0        |
| `set_milestones`                    | 0.5.0        |
| `set_preference_topics`             | 0.5.0        |
| `set_preferences`                   | 0.5.0        |
| `set_preferences_batch`             | 0.5.0        |
| `set_profile_panel_layout`          | 0.5.0        |
| `set_property_write_proof`          | 0.5.0        |
| `set_recommend_settings`            | 0.5.0        |
| `set_traits`                        | 0.5.0        |
| `source_stats`                      | 0.5.0        |
| `test_consent_webhook`              | 0.5.0        |
| `test_destination`                  | 0.5.0        |
| `test_transformation`               | 0.5.0        |
| `test_warehouse_connection`         | 0.5.0        |
| `trait_history`                     | 0.5.0        |
| `transformation_failures`           | 0.5.0        |
| `transformation_shadow`             | 0.5.0        |
| `transformation_stats`              | 0.5.0        |
| `update_audience`                   | 0.5.0        |
| `update_destination`                | 0.5.0        |
| `update_key`                        | 0.5.0        |
| `update_org`                        | next release |
| `update_property`                   | 0.5.0        |
| `update_source`                     | 0.5.0        |
| `upsert_catalog_items`              | 0.5.0        |
| `verify_integration`                | 0.5.0        |
| `visitor_token_revoke`              | 0.5.0        |
| `webhook_rotate_secret`             | 0.5.0        |
| `whoami`                            | 0.5.0        |
<!-- since:tools:end -->
