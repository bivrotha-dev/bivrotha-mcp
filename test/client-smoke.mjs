#!/usr/bin/env node
// A minimal Streamable HTTP MCP client that checks what a real client has to get right against a
// Bivrotha MCP endpoint: initialize with and without the elicitation capability, tools/list, a read
// tool, and a sensitive tool confirmed by token and by elicitation. Nothing is changed unless you
// pass --approve (answer the elicitation yes) or --run (redeem the token).
//
//   BIVROTHA_TOKEN=bvpat_... node test/client-smoke.mjs https://mcp.bivrotha.com/mcp \
//     --tool rotate_key --args '{"orgId":"<sandbox org>","id":"<key id>"}' \
//     [--approve] [--run] [--table "<client name>"]
//
// Use a sandbox org (an agent token created with sandbox: true) for --approve and --run. The default
// answer to the question is "decline", so a plain run never changes anything. --table prints one row
// for the tested-clients table in docs/ai-agents.md. Exit code 1 when a check fails.
// Node 18+, no dependencies.
import { argv, env, exit } from "node:process";

const [url, ...rest] = argv.slice(2);
const opt = (n) => (rest.includes(`--${n}`) ? rest[rest.indexOf(`--${n}`) + 1] : undefined);
const flag = (n) => rest.includes(`--${n}`);
if (!url || !env.BIVROTHA_TOKEN) {
  console.error("usage: BIVROTHA_TOKEN=... client-smoke.mjs <mcp url> [--tool name] [--args json]");
  console.error("       [--approve] [--run] [--table label]");
  exit(2);
}
const tool = opt("tool") ?? "rotate_key";
const toolArgs = JSON.parse(opt("args") ?? "{}");
const approve = flag("approve");

const checks = [];
const check = (name, ok, detail = "") => {
  checks.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${detail ? `: ${detail}` : ""}`);
  return Boolean(ok);
};

let nextId = 1;
const post = (body, session) =>
  fetch(url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${env.BIVROTHA_TOKEN}`,
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
      ...(session ? { "mcp-session-id": session } : {}),
    },
    body: JSON.stringify(body),
  });
const msg = (method, params) => ({ jsonrpc: "2.0", id: nextId++, method, params });
const call = (name, args, session) => post(msg("tools/call", { name, arguments: args }), session);
const textOf = (r) => r?.result?.content?.[0]?.text ?? "";

/** The parsed `data:` of each event of a text/event-stream body. */
async function* events(res) {
  const dec = new TextDecoder();
  let buf = "";
  for await (const chunk of res.body) {
    buf += dec.decode(chunk, { stream: true });
    for (let i = buf.indexOf("\n\n"); i >= 0; i = buf.indexOf("\n\n")) {
      const data = buf
        .slice(0, i)
        .split("\n")
        .find((l) => l.startsWith("data: "));
      buf = buf.slice(i + 2);
      if (data) yield JSON.parse(data.slice(6));
    }
  }
}

async function initialize(capabilities) {
  const clientInfo = { name: "bivrotha-client-smoke", version: "1" };
  const params = { protocolVersion: "2025-06-18", capabilities, clientInfo };
  const res = await post(msg("initialize", params));
  const body = await res.json();
  const session = res.headers.get("mcp-session-id");
  await post({ jsonrpc: "2.0", method: "notifications/initialized" }, session);
  return { body, session };
}

// 1. A client that cannot be asked: no session, and the token flow.
const plain = await initialize({});
const info = plain.body.result?.serverInfo;
check("initialize without elicitation", info?.name, `server ${info?.version}`);
check("no session id without the capability", plain.session === null);

const list = await (await post(msg("tools/list", {}))).json();
const tools = list.result?.tools ?? [];
check(
  "tools/list",
  tools.some((t) => t.name === "whoami"),
  `${tools.length} tools`,
);
const sensitive = tools.find((t) => t.name === tool);
const prop = sensitive?.inputSchema?.properties?.confirmationToken;
check(`${tool} takes confirmationToken`, prop?.type === "string");

const who = await (await call("whoami", {})).json();
check("read tool (whoami)", who.result && !who.result.isError);

let ask;
try {
  ask = JSON.parse(textOf(await (await call(tool, toolArgs)).json()));
} catch {
  // not JSON: ask stays undefined and the check below fails
}
const tokenShape = /^bvc_[0-9a-f]{32}$/.test(ask?.confirmationToken ?? "");
check("sensitive tool asks first", ask?.confirmationRequired === true && tokenShape);
const bare = await (await call(tool, { ...toolArgs, confirm: true })).json();
check("a bare confirm: true is refused", textOf(bare).includes("confirmationRequired"));
if (flag("run") && ask?.confirmationToken) {
  const withToken = { ...toolArgs, confirmationToken: ask.confirmationToken };
  const done = await (await call(tool, withToken)).json();
  check("token redeems", done.result && !done.result.isError);
  const replay = await (await call(tool, withToken)).json();
  check("token is single use", textOf(replay).includes("confirmation_token_invalid"));
}

// 2. A client that can be asked: a signed session, and an event stream carrying the question.
const asked = await initialize({ elicitation: {} });
check("initialize with elicitation returns a session", asked.session);
if (asked.session) {
  const res = await call(tool, toolArgs, asked.session);
  const streaming = (res.headers.get("content-type") ?? "").includes("text/event-stream");
  check("sensitive call streams", streaming);
  let questions = 0;
  for await (const m of streaming ? events(res) : []) {
    if (m.method === "elicitation/create") {
      questions++;
      check("question names the change", m.params?.message, m.params?.message);
      const result = approve
        ? { action: "accept", content: { approve: true } }
        : { action: "decline" };
      await post({ jsonrpc: "2.0", id: m.id, result }, asked.session);
    } else if (m.result) {
      const text = textOf(m);
      if (approve) check("accepted answer runs the tool", !m.result.isError, text.slice(0, 80));
      else check("declined answer stops the tool", text === "Declined by the user.", text);
    }
  }
  check("server asked before running", questions === 1);
}

const failed = checks.filter((c) => !c.ok);
const date = new Date().toISOString().slice(0, 10);
const names = failed.map((c) => c.name).join(", ");
const verdict = failed.length ? `failed: ${names}` : "all checks passed";
if (opt("table"))
  console.log(`\n| ${opt("table")} | ${date} | ${info?.version ?? "?"} | ${verdict} |`);
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
exit(failed.length ? 1 : 0);
