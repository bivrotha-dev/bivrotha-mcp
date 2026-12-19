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

- **Orientation**: `whoami`, `doctor`, `list_orgs`, `billing_summary`, `get_billing_identity`, `list_invoices`, `list_properties`, `register_property`, `update_property`
- **People**: `lookup_profile` (`include`, `keys`, `explain`), `get_group`, `put_group`, `list_groups`, `delete_group`, `get_event_policy`, `set_event_policy`, `get_features` (edge),
  `profile_changes` (edge), `alias_identity` (edge, confirm), `recommend`, `consent_status`, `get_tombstone`, `lift_tombstone` (confirm),
  `get_consent_settings`, `set_consent_settings` (`cmp`: the org's consent platform),
  `get_preferences` (with `history: true`: who or what set each value), `set_preferences`
- **Lookalikes**: `lookalike_query` (what visitors like this one went on to do, from context alone for a first visit),
  `lookalike_score` (edge: one visitor's `{score, percentile}` against a seed),
  `lookalike_seeds` (list, add, remove), `lookalike_backtest` (run, show)
- **Aspects**: `list_aspects` (`search`, `domain`, `sensitivity`, `sort`, `cursor`, `all`), `get_aspect` (in/out relations and the graph, `depth` 1 or 2),
  `override_aspect`, `clear_aspect_override`
- **Privacy**: `retention_preview` (dry run of an event retention policy: how many stored events it would delete on the next hourly run; writes nothing)
- **Paging**: `list_all` pages any management list (`path`, `query` with `sort`/`search`/`filter[field]`, `cursor`, or `all: true` up to `maxItems`, default 1000)
- **Events**: `send_test_event` (edge), `event_fate` (edge), `recent_events`, `explain_event`
- **Schemas**: `list_schemas`, `put_schema`, `list_schema_settings`, `put_schema_settings`
- **Stored events**: `delete_events` (a real deletion needs `confirm: true`; `dryRun` counts), `refund_event`, `list_refunds`, `revenue_report`
- **Audiences**: `list_audiences`, `preview_audience`, `create_audience`, `update_audience`, `draft_audience`, `list_audience_drafts`
- **Analytics**: `query_analytics` (`series`, `funnel`, `usage`)
- **Flags**: `list_flags`, `save_flag`
- **Catalog items**: `list_catalog_items`, `upsert_catalog_items`, `replace_catalog_items` (whole-catalog swap, needs confirm)
- **Destinations**: `list_destinations`, `create_destination`, `update_destination`
- **Keys**: `list_keys`, `create_key`, `rotate_key`, `revoke_key`
- **Sources**: `list_sources`, `create_source` (server or public), `update_source`, `rotate_source`, `delete_source` (rotate and delete need confirm)

Errors an agent can act on come back as one line first: `plan_upgrade_required: <feature> needs the <plan> plan` (402),
`server_only: ...` / `forbidden: ...` (403) and `invalid_cursor: ...` (list again without the cursor).

Changes to sharing, consent, destinations and keys return `confirmationRequired` first and run only when called again with `confirm: true`, after the user agrees. Tools carry `readOnlyHint` / `destructiveHint` annotations.

Full guide: https://bivrotha.com/md/ai-agents.md · Agent docs index: https://bivrotha.com/llms.txt

| Variable                                   | Needed for                        | Default                     |
| ------------------------------------------ | --------------------------------- | --------------------------- |
| `BIVROTHA_TOKEN`                           | management tools                  |                             |
| `BIVROTHA_API_KEY`, `BIVROTHA_PROPERTY_ID` | `send_test_event`, `get_features` |                             |
| `BIVROTHA_API_URL`                         |                                   | `https://app.bivrotha.com`  |
| `BIVROTHA_EDGE_URL`                        |                                   | `https://edge.bivrotha.com` |

Give the agent its own short-lived token (`POST /api/v1/tokens` with `expiresInDays`), never your personal one.

## Tools

| Tool                   | Input                                 | Does                                                                                                     |
| ---------------------- | ------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| `register_property`    | `orgId`, `nicheNode?`, `sharingMode?` | Creates a property                                                                                       |
| `send_test_event`      | `event`, `props?`, `accountId?`       | Sends one analytics-purpose event   with a fresh test subject                                            |
| `list_schemas`         | `orgId`, `event?`                     | Lists schemas or fetches one                                                                             |
| `get_features`         | `subject`, `purpose`, `names?`        | Reads profile features; use the short purpose (`personalization`)                                        |
| `draft_audience`       | `orgId`, `description`                | Drafts an audience from plain English; a human approves it in the dashboard (audited as an agent action) |
| `list_audience_drafts` | `orgId`                               | Drafts and their approval status                                                                         |

A test event that returns 202 is only processed if your organization's member policy and a consent receipt allow it ([purposes](https://bivrotha.com/docs/concepts/purposes)).

## Documentation

- [AI agents guide](https://bivrotha.com/docs/ai-agents)
- [Purposes and consent](https://bivrotha.com/docs/concepts/purposes)
- [Management API reference](https://bivrotha.com/docs/management-api)
- [Known issues](https://bivrotha.com/docs/known-issues)
- Changelog: https://bivrotha.com/docs/changelog

## License

Apache-2.0.

This repository is a read-only mirror of the package in the Bivrotha monorepo. Open issues here; changes land upstream and sync automatically.
