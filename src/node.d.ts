// Minimal Node typings: avoids a @types/node dependency.
declare module "node:fs" {
  export function readFileSync(p: string | URL, enc: "utf8"): string;
  export function existsSync(p: string | URL): boolean;
}
declare module "node:child_process" {
  export function spawnSync(
    cmd: string,
    args: string[],
    opts: { encoding: "utf8" },
  ): { error?: Error; status: number | null; stdout: string };
}
declare const process: {
  platform: string;
  argv: string[];
  env: Record<string, string | undefined>;
  exitCode: number | undefined;
  stdin: { setEncoding(e: string): void; on(ev: "data" | "end", cb: (c: string) => void): void };
  stdout: { write(s: string): void };
  stderr: { write(s: string): void };
  exit(code?: number): never;
};
