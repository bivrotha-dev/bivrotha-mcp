// Minimal Node typings: avoids a @types/node dependency.
declare module "node:fs" {
  export function readFileSync(p: string, enc: "utf8"): string;
}
declare const process: {
  argv: string[];
  env: Record<string, string | undefined>;
  exitCode: number | undefined;
  stdin: { setEncoding(e: string): void; on(ev: "data" | "end", cb: (c: string) => void): void };
  stdout: { write(s: string): void };
};
