/**
 * Reuse `bivrotha login` (CLI) credentials so the stdio server needs no BIVROTHA_TOKEN.
 * Mirrors sdk/cli/src/ctx.ts: config dir, profile selection and secret account names
 * (`token:<profile>`, `key:<property>`); environment variables always win.
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

type Env = Record<string, string | undefined>;
interface Profile {
  apiUrl?: string;
  edgeUrl?: string;
  org?: string;
  property?: string;
}
interface ConfigFile {
  current?: string;
  profiles?: Record<string, Profile>;
}
export interface CliCreds {
  apiUrl?: string | undefined;
  edgeUrl?: string | undefined;
  token?: string | undefined;
  apiKey?: string | undefined;
  propertyId?: string | undefined;
  orgId?: string | undefined;
}

export function cliConfigDir(env: Env): string {
  if (env.BIVROTHA_CONFIG_DIR) return env.BIVROTHA_CONFIG_DIR;
  return `${env.XDG_CONFIG_HOME || `${env.HOME ?? ""}/.config`}/bivrotha`;
}

const readJson = <T>(f: string): T | undefined => {
  try {
    return JSON.parse(readFileSync(f, "utf8")) as T;
  } catch {
    return undefined;
  }
};

const run = (cmd: string, args: string[]) => {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  return r.error || r.status !== 0 ? undefined : r.stdout.trim() || undefined;
};

/** Same stores as the CLI: macOS keychain, libsecret, else credentials.json (0600). */
export function osSecret(dir: string, platform: string): (account: string) => string | undefined {
  const file = () => readJson<Record<string, string>>(`${dir}/credentials.json`) ?? {};
  const svc = "bivrotha-cli";
  return (a) => {
    const fromOs =
      platform === "darwin"
        ? run("security", ["find-generic-password", "-s", svc, "-a", a, "-w"])
        : platform === "linux"
          ? run("secret-tool", ["lookup", "service", svc, "account", a])
          : undefined;
    return fromOs ?? file()[a];
  };
}

/** Pure resolution: env > saved CLI profile. `secret` is only consulted for a saved profile. */
export function resolveCliCreds(
  env: Env,
  file: ConfigFile | undefined,
  secret: (account: string) => string | undefined,
): CliCreds {
  const name = env.BIVROTHA_PROFILE || file?.current || "default";
  const p = file?.profiles?.[name];
  const vault = p ? secret : () => undefined;
  const propertyId = env.BIVROTHA_PROPERTY_ID || p?.property;
  return {
    apiUrl: env.BIVROTHA_API_URL || p?.apiUrl,
    edgeUrl: env.BIVROTHA_EDGE_URL || p?.edgeUrl,
    token: env.BIVROTHA_TOKEN || vault(`token:${name}`),
    apiKey: env.BIVROTHA_API_KEY || (propertyId ? vault(`key:${propertyId}`) : undefined),
    propertyId,
    orgId: env.BIVROTHA_ORG || p?.org,
  };
}

export function loadCliCreds(env: Env, platform: string): CliCreds {
  const dir = cliConfigDir(env);
  return resolveCliCreds(env, readJson<ConfigFile>(`${dir}/config.json`), osSecret(dir, platform));
}
