#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { postmanFromOpenApi } from "./postman.ts";
import { handleLine, VERSION } from "./server.ts";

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
  const cfg = {
    apiUrl: (env.BIVROTHA_API_URL ?? "https://app.bivrotha.com").replace(/\/+$/, ""),
    edgeUrl: (env.BIVROTHA_EDGE_URL ?? "https://edge.bivrotha.com").replace(/\/+$/, ""),
    token: env.BIVROTHA_TOKEN,
    apiKey: env.BIVROTHA_API_KEY,
    propertyId: env.BIVROTHA_PROPERTY_ID,
    orgId: env.BIVROTHA_ORG,
    readOnly: /^(1|true|yes)$/i.test(env.BIVROTHA_MCP_READ_ONLY ?? ""),
    tools: env.BIVROTHA_MCP_TOOLS?.split(",")
      .map((t) => t.trim())
      .filter(Boolean),
  };
  let buf = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (chunk) => {
    buf += chunk;
    const lines = buf.split("\n");
    buf = lines.pop() ?? "";
    for (const l of lines) {
      if (l.trim()) void handleLine(l, cfg).then((r) => r && process.stdout.write(`${r}\n`));
    }
  });
}
