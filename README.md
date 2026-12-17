# @bivrotha/mcp

Model Context Protocol server that lets AI agents set up and inspect Bivrotha: register properties, send test events, list schemas, read profile features and draft audiences. Runs locally over stdio.

## Configure

```json
{
  "mcpServers": {
    "bivrotha": {
      "command": "npx",
      "args": ["-y", "@bivrotha/mcp"],
      "env": { "BIVROTHA_TOKEN": "bvpat_...", "BIVROTHA_API_KEY": "bvk_...", "BIVROTHA_PROPERTY_ID": "<propertyId>" }
    }
  }
}
```

Claude Code: `claude mcp add bivrotha -e BIVROTHA_TOKEN=bvpat_... -e BIVROTHA_API_KEY=bvk_... -e BIVROTHA_PROPERTY_ID=<id> -- npx -y @bivrotha/mcp`

| Variable | Needed for | Default |
|---|---|---|
| `BIVROTHA_TOKEN` | management tools | |
| `BIVROTHA_API_KEY`, `BIVROTHA_PROPERTY_ID` | `send_test_event`, `get_features` | |
| `BIVROTHA_API_URL` | | `https://app.bivrotha.com` |
| `BIVROTHA_EDGE_URL` | | `https://edge.bivrotha.com` |

Give the agent its own short-lived token (`POST /api/v1/tokens` with `expiresInDays`), never your personal one.

## Tools

| Tool | Input | Does |
|---|---|---|
| `register_property` | `orgId`, `nicheNode?`, `sharingMode?` | Creates a property |
| `send_test_event` | `event`, `props?`, `accountId?` | Sends one `PURPOSE_ANALYTICS` event with a fresh test subject |
| `list_schemas` | `orgId`, `event?` | Lists schemas or fetches one |
| `get_features` | `subject`, `purpose`, `names?` | Reads profile features; use the short purpose (`personalization`) |
| `draft_audience` | `orgId`, `description` | Drafts an audience from plain English; a human approves it in the dashboard (audited as an agent action) |
| `list_audience_drafts` | `orgId` | Drafts and their approval status |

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
