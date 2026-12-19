type Json = Record<string, unknown>;

/**
 * Postman v2.1 collection from the OpenAPI document served at /api/v1/openapi.json. An operation
 * that names its own server (the edge operations of `?include=edge`, DX-83) keeps it.
 */
export function postmanFromOpenApi(api: Json): Json {
  const title = String((api.info as Json | undefined)?.title ?? "Bivrotha API");
  const base = String((api.servers as Json[] | undefined)?.[0]?.url ?? "/api/v1");
  const item: Json[] = [];
  for (const [path, ops] of Object.entries((api.paths as Record<string, Json>) ?? {})) {
    for (const [method, raw] of Object.entries(ops)) {
      const op = raw as Json;
      const params = (op.parameters as Json[] | undefined) ?? [];
      const query = params
        .filter((p) => p.in === "query")
        .map((p) => ({ key: String(p.name), value: "", disabled: p.required !== true }));
      const own = String((op.servers as Json[] | undefined)?.[0]?.url ?? "");
      const root = own ? own.replace(/\/$/, "") : `{{baseUrl}}${base}`;
      const url = `${root}${path.replace(/\{(\w+)\}/g, ":$1")}`;
      const bodySchema = (
        ((op.requestBody as Json | undefined)?.content as Json | undefined)?.["application/json"] as
          | Json
          | undefined
      )?.schema;
      item.push({
        name: `${method.toUpperCase()} ${path}`,
        request: {
          method: method.toUpperCase(),
          header: bodySchema ? [{ key: "content-type", value: "application/json" }] : [],
          url: {
            raw: url + (query.length ? `?${query.map((q) => `${q.key}=`).join("&")}` : ""),
            host: [own ? root : "{{baseUrl}}"],
            path: `${own ? "" : base}${path}`
              .split("/")
              .filter(Boolean)
              .map((s) => s.replace(/^\{(\w+)\}$/, ":$1")),
            query,
            variable: params
              .filter((p) => p.in === "path")
              .map((p) => ({ key: String(p.name), value: "" })),
          },
          description: String(op.summary ?? ""),
          ...(bodySchema ? { body: { mode: "raw", raw: "{}" } } : {}),
        },
      });
    }
  }
  return {
    info: {
      name: title,
      schema: "https://schema.getpostman.com/json/collection/v2.1.0/collection.json",
    },
    variable: [{ key: "baseUrl", value: "http://localhost:3000" }],
    item,
  };
}
