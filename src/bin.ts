#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { postmanFromOpenApi } from "./postman.ts";
import { handleLine } from "./server.ts";

const env = process.env;
const [flag, file] = process.argv.slice(2);
if (flag === "--postman") {
  // bivrotha-mcp --postman openapi.json > bivrotha.postman_collection.json
  process.stdout.write(
    `${JSON.stringify(postmanFromOpenApi(JSON.parse(readFileSync(file ?? "", "utf8"))), null, 2)}\n`,
  );
} else {
  const cfg = {
    apiUrl: (env.BIVROTHA_API_URL ?? "http://localhost:3000").replace(/\/+$/, ""),
    edgeUrl: (env.BIVROTHA_EDGE_URL ?? "http://localhost:8080").replace(/\/+$/, ""),
    token: env.BIVROTHA_TOKEN,
    apiKey: env.BIVROTHA_API_KEY,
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
