# Changelog

All notable changes to this SDK. Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [semver](https://semver.org/) (see STABILITY.md).

## [Unreleased]

### Removed

- **Breaking** The feature flag and experiment tools (`list_flags`, `save_flag`, `evaluate_flag`, `copy_flag`, `flag_history`, `flag_stats`, `*_experiment`, `experiment_results`), the `flags` profile section, the `flags` clone and promote section, and `variantStrategies` on recommendation slots.


## [0.5.0] - 2026-12-22

The deprecation-notice period and the release-candidate week were waived for this pre-1.0 release; see Migration.

### Added

- Tools `lookup_profiles` (read: up to 100 people, 1,000 when only `segments`, `predictions`, `computed`, `preferences`, `consent` or `state` are asked), `list_profile_changes`, `list_preference_definitions`, `put_preference_definition`, `delete_preference_definition` (confirmation), `list_computed_traits`, `put_computed_trait`, `delete_computed_trait` (confirmation), `list_predictions`, `get_prediction`, `create_prediction`, `update_prediction` (`ifMatch` is sent as `If-Match`), `retire_prediction` (confirmation), `identity_debug` and `unmerge_identity` (confirmation unless `dryRun`) (PF-118). `clear_preferences`, and `set_preferences` when it only removes values, now need the user's confirmation (`confirmationToken`).
- Tools `journey_versions` and `journey_version` (read: a journey's published versions, one definition, or the diff against another version with `against`) and `journey_activate` (write: roll back by publishing an earlier version again; `running` moves, restarts or ends the people on the versions in between). `journey_stats` takes `windowSecs`, `from`, `to`, `grain` and `version`, and a journey with a goal answers conversions, revenue, lift with its interval and p-value (AJ-42, AJ-55).
- Group mode (MK-97): `BIVROTHA_GROUP_TOKEN` (a `g1.` store token) makes the server serve one store and nothing else. `token`, `apiKey`, `propertyId` and `orgId` are ignored and never sent; only tools marked `group` are listed and callable (any other name is `unknown tool`), the store comes from `GET /v1/group-tokens/me` and never from an argument, and a tool is listed only when the token holds the scope it needs. New read tools `get_store`, `get_customer_relationship`, `lookup_customer_relationships`, `list_store_audiences`, `store_audience_members`, `store_audience_membership`, `query_store_analytics`, `store_analytics_series`, `store_analytics_breakdown`, `store_analytics_funnel`, `store_analytics_retention` and `recommend_in_store`; `whoami` answers the store, scopes and expiry. An expired token is one line: "the store token expired; ask the platform for a new one". The hosted `/mcp` endpoint accepts a `g1.` bearer the same way. Calls carry `X-Bivrotha-Client: mcp/<version>`.
- Tools `get_interest_settings` (read) and `set_interest_settings` (write): event weights, half-lives, after-purchase rules and interest attributes (PF-33, PF-34, PF-37). `set_profile_change_settings` takes `interestRules`, `scoreDeltas` and `kindsDisabled` (PF-106); `update_property` takes `interestAttributes`.
- Tool `list_approvals` (read): config approval requests with their expiry, approvals so far of the required number (quorum), each decision, and for emergency writes the reason, review date and reviewer (OP-29).
- Tools `consent_lookup` (read: up to 1000 people's consent at once), `set_consent_batch` (sensitive, needs confirmation: at most 100 consent rows, `dryRun` stores nothing) and `consent_proof` (read: the signed proof of one person's consent history) (CS-17, CS-20).
- Tools `prediction_scores`, `prediction_score_history`, `profile_change_settings` (read) and `set_profile_change_settings` (write): every score of a model with its model version, one person's score history, and the per-model `score_moved` rules (AJ-64, AJ-65).
- `query_analytics` takes `cursor` (breakdown, and query of kind events) and answers `nextCursor` when more rows exist (AJ-102).
- `set_traits_bulk` (EV-75): traits for up to 1000 accounts in one call through `POST /v1/traits/batch`. `set_traits` takes `scope` and `lookup_profile` takes `traitProperty` (EV-76).
- Tool `consent_notice_impact` (read): what a consent notice list would do before it is saved, per material version (CS-18).
- Toolsets (DX-75): every tool is in one of `core`, `people`, `events`, `debug`, `config`, `analytics`, `audiences`, `catalog`, `keys`, `billing`. `BIVROTHA_MCP_TOOLSETS=debug,config` (hosted: `?toolsets=`) serves only those and `core`; the default is all, and an unknown name is an error that lists the valid ones. `initialize` says which toolsets are served.
- Tools `get_request`, `list_requests`, `data_health`, `debug_traces`, `config_state`, `config_plan`, `start_experiment`, `stop_experiment`, `journey_dry_run`, `journey_stats`, `test_transformation`, `list_connectors`, `connector_catalog`, `list_webhooks`, `webhook_deliveries`, `test_webhook`, `list_dsr`, `get_dsr`, `create_dsr` and `search_docs` (the docs search, no token).
- Typed results (DX-76): every tool lists an `outputSchema` and `tools/call` returns `structuredContent` next to the JSON text (an array as `{items}`). Docs as resources (`bivrotha://docs/<slug>`, `resources/list`, `resources/templates/list`, `resources/read`) and six prompts (`prompts/list`, `prompts/get`).
- List envelope (DX-87): the paged list tools (`all` and cursor paging) send `Accept: application/vnd.bivrotha.list+json`, so they answer `{items, total, nextCursor}` (default page 100) instead of a bare array; `all: true` reads every page as before.

- Tools `propose_aspect_change` (write: propose a change to the standard aspect map, PF-48) and `aspect_question` (read: the questions that ask for up to 50 aspects, to generate a form, PF-57).
- Tools `export_profiles` (PF-110: one page of the profile export by change, audience or section, with the cursor and `asOf`) and `list_export_contracts` (PF-111: the versioned column contract of every export dataset). `lookup_profile` takes `class` (PF-Q12).
- `dryRun: true` on every write and sensitive tool: returns the diff, what the write needs (permission, plan, approval) and the audit events, changes nothing and needs no confirmation. Refused unless `GET /agents/me` reports `capabilities.dryRun`; fails with `dry run not honoured` when an answer lacks `Preference-Applied: dry-run`. `replace_catalog_items` returns the created, updated and deleted counts; `alias_identity` previews the merge.
- Tool `property_app_clients_set` (CS-80): register a property's native apps and set what a public-key call with no Origin must prove (`open`, `visitor_token`, `attested`); a prod property needs `confirm: true`.
- Tools `destination_data_flow` (read: what a destination, or every destination of a group, received per purpose, country and field name, with the vendor and its role) and `connect_destination_session` (sensitive: a single-use hosted link where a group's tenant creates its own destination). `create_destination` takes `groupId` and `groupMatch`.
- Tool `search_aspects` (`q`, `limit`, `domain`, `sensitivity`): ranked, explained search over the standard aspect map. `list_aspects` gains `type`, `sources`, `purposes`, `pii`, `explicitConsent`, `overridden`, `enabled`, `fields`, `compact` and `relations`.
- Tool `update_org`: change the org's legal name, display name, jurisdictions or notice contacts (`contacts`: technical, billing, security, privacy).
- Tool `get_limits` (read): the edge's limits and `rateLimits.buckets` (public, no key).
- Tool `alias_identities_batch` (up to 1000 anonymous-id/account pairs in one call, per-pair status, `observedAt`, `dryRun`; a real run needs confirmation).
- Tools `recommend_evaluation_start` and `recommend_evaluation_get` (RC-87): evaluate a recommendation slot configuration offline against the current one before shipping it, and read the two metric sets and their difference. `recommend_strategies` (RC-86): the model cards with the daily offline replay per catalog (attribute hit rates, coverage, owner concentration, novelty).
- Tool `config_drift` (read): the resources a config file manages that were edited outside the file since the last apply (`GET /config/drift`), with who edited them and how.
- Tool `catalog_feeds` (list, columns, create, update, run, rotate_token, delete): pull feeds that fill a catalog, changed in place with PATCH, with `fieldMap`, delta runs (`full`) and hook token rotation.
- Elicitation: when the client declares the capability, the user is asked through the client
  (stdio and the hosted endpoint). `Config.elicit`, `Config.confirmations` and the `stdioServer`
  transport are the seams.
- Approval policy: a sensitive write the organization gates answers
  `{approvalRequired, approvalId, status, next}` and files one request; once approved, the same
  call sends it as `x-config-approval`. Hints for `approval_not_approved` and
  `approval_digest_mismatch`.
- `canonicalJson`, `canonicalHash`, `sha256Hex` exports (the CLI's `planDigest` canonicalisation).
- `test/client-smoke.mjs`, a minimal Streamable HTTP client for checking an endpoint.

### Changed

- `destructiveHint` is true only for a tool that deletes or overwrites (it was true for every tool that needs confirmation); `openWorldHint` is true for the tools that reach a system outside the platform, `idempotentHint` for the PUT-style tools.
- The server exits with `not_a_management_token` when `BIVROTHA_TOKEN` starts with `bvk_` or `bvp_`; the message never holds the token.
- `lookup_profile` `keys` is described as globs over `<section>.<key>`, e.g. `interest.fashion/*, trait.plan`.
- A sensitive call is confirmed with a single-use `confirmationToken` (`bvc_`, 5 minutes, bound to
  the tool and the arguments), not by the model setting `confirm: true`. A bare `confirm: true`
  returns `confirmationRequired` again; `confirm` stays in the schemas for this minor version.
  Errors: `confirmation_token_invalid`, `confirmation_token_expired`,
  `confirmation_arguments_changed`.
- `save_flag` with `confirm: true` (a prod property) needs the token too.

### Migration

- Clients that pre-set `confirm: true` must now send the `confirmationToken` returned by the first call.
- The management token must be a management token: a `bvk_` or `bvp_` value is now refused with `not_a_management_token`.

## [0.4.0] - 2026-12-18

### Added

- Tools `lookalike_query`, `lookalike_seeds`, `lookalike_backtest`.
- Tools `lookalike_score` (edge) and `list_all` (any management list, one page or every page).
- `list_aspects` takes `sensitivity`, `sort` and `all`.
- Typed error text for 402 `plan_upgrade_required` (required plan), 403 `server_only`/`forbidden`
  and `invalid_cursor`; `HttpError.code` carries the code.

## [0.3.0] - 2026-12-18

### Changed

- Version aligned to 0.3.0 with every other Bivrotha SDK.

## [0.2.0] - 2026-12-17

### Added

- `get_preferences` (with `history: true`, who or what set each value) and `set_preferences`.
- Reads the `NET_*` names as fallbacks for the `BIVROTHA_*` variables, like the CLI.
- Tools to look people up, recommend and query analytics (`breakdown` and `query` kinds).
