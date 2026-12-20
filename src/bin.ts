#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { loadCliCreds } from "./cliauth.ts";
import { postmanFromOpenApi } from "./postman.ts";
import { parseToolsets, TOOLSETS, unknownToolsets, VERSION } from "./server.ts";
import { stdioServer } from "./stdio.ts";

const env = process.env;
const [flag, file] = process.argv.slice(2);
if (flag === "--postman") {
  // bivrotha-mcp --postman openapi.json > bivrotha.postman_collection.json
  process.stdout.write(
    `${JSON.stringify(postmanFromOpenApi(JSON.parse(readFileSync(file ?? "", "utf8"))), null, 2)}\n`,
  );
} else if (flag === "--version") {
  process.stdout.write(`${VERSION}\n`);
} else {
  // Env first (NET_* are the deprecated pre-rename names), then the `bivrotha login` profile.
  const v = (k: string) => env[`BIVROTHA_${k}`] ?? env[`NET_${k}`];
  // BIVROTHA_TOKEN, then the deprecated BIVROTHA_API_TOKEN and NET_API_TOKEN (same order as the CLI)
  const old = ["BIVROTHA_API_TOKEN", "NET_API_TOKEN"].find((n) => env[n]);
  const token = env.BIVROTHA_TOKEN || env.BIVROTHA_API_TOKEN || env.NET_API_TOKEN || v("TOKEN");
  if (!env.BIVROTHA_TOKEN && old)
    process.stderr.write(`warning: ${old} is deprecated; use BIVROTHA_TOKEN\n`);
  const cli = loadCliCreds(
    {
      ...env,
      BIVROTHA_API_URL: v("API_URL"),
      BIVROTHA_EDGE_URL: v("EDGE_URL"),
      BIVROTHA_TOKEN: token,
      BIVROTHA_API_KEY: v("API_KEY"),
      BIVROTHA_PROPERTY_ID: v("PROPERTY_ID"),
      BIVROTHA_ORG: v("ORG"),
    },
    process.platform,
  );
  const cfg = {
    apiUrl: (cli.apiUrl ?? "https://app.bivrotha.com").replace(/\/+$/, ""),
    edgeUrl: (cli.edgeUrl ?? "https://edge.bivrotha.com").replace(/\/+$/, ""),
    token: cli.token,
    apiKey: cli.apiKey,
    propertyId: cli.propertyId,
    orgId: cli.orgId,
    // OP-12: the environment data space (prod, staging or dev) calls read and write by default
    environment: ["prod", "staging", "dev"].includes(env.BIVROTHA_ENV_SPACE ?? "")
      ? (env.BIVROTHA_ENV_SPACE as "prod" | "staging" | "dev")
      : undefined,
    readOnly: /^(1|true|yes)$/i.test(env.BIVROTHA_MCP_READ_ONLY ?? ""),
    tools: env.BIVROTHA_MCP_TOOLS?.split(",")
      .map((t) => t.trim())
      .filter(Boolean),
    toolsets: parseToolsets(env.BIVROTHA_MCP_TOOLSETS),
    // Group mode (MK-97) is exclusive: with a group token the other credentials are ignored and never sent
    groupToken: env.BIVROTHA_GROUP_TOKEN || undefined,
  };
  const badToolsets = unknownToolsets(cfg.toolsets);
  if (badToolsets.length) {
    process.stderr.write(
      `unknown toolset in BIVROTHA_MCP_TOOLSETS: ${badToolsets.join(", ")}; valid toolsets are ${TOOLSETS.join(", ")}\n`,
    );
    process.exit(1);
  }
  if (cfg.groupToken && !cfg.groupToken.startsWith("g1.")) {
    process.stderr.write(
      "not_a_group_token: BIVROTHA_GROUP_TOKEN must be a g1. group token (POST /v1/group-tokens)\n",
    );
    process.exit(1);
  }
  // Credential kind by prefix (DX-11): a property key is not a management token. Never printed.
  if (cfg.token?.startsWith("bvk_") || cfg.token?.startsWith("bvp_")) {
    process.stderr.write(
      "not_a_management_token: BIVROTHA_TOKEN is a property key (bvk_ or bvp_); use a bvpat_ management token\n",
    );
    process.exit(1);
  }
  const onLine = stdioServer(cfg, (l) => process.stdout.write(`${l}\n`));
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buf += chunk;
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const l of lines) {
      if (l.trim()) void onLine(l);
    }
  });
}
