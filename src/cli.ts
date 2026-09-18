import { parseArgs } from "node:util";
import { pathToFileURL } from "node:url";

import { DEFAULT_RPC, formatWei, type RpcConfig } from "./rpc.ts";
import { watchAddress, type WatchEvent } from "./watch.ts";

export type CliOptions = {
  address: string;
  rpc: string;
  intervalMs: number;
  once: boolean;
  decimals: number;
  json: boolean;
  config: RpcConfig;
};

const HELP = [
  "usage: wwatch <address> [options]",
  "",
  "  --rpc <url>        JSON-RPC endpoint (default http://localhost:8545)",
  "  --interval <secs>  seconds between polls (default 15)",
  "  --once             take a single reading and exit",
  "  --decimals <n>     display decimals (default 18)",
  "  --json             emit one JSON object per reading",
  "  --help             print this text",
].join("\n");

function readPositive(raw: string | undefined, fallback: number, label: string): number {
  if (raw === undefined) {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`bad ${label}: ${raw}`);
  }
  return value;
}

export function parseCli(argv: string[]): CliOptions | null {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      rpc: { type: "string" },
      interval: { type: "string" },
      once: { type: "boolean", default: false },
      decimals: { type: "string" },
      json: { type: "boolean", default: false },
      help: { type: "boolean", default: false },
    },
  });
  if (values.help) {
    return null;
  }
  const address = positionals[0];
  if (!address) {
    throw new Error("missing address argument");
  }
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) {
    throw new Error(`bad address: ${address}`);
  }
  const rpc = values.rpc ?? DEFAULT_RPC.url;
  const intervalMs = Math.round(readPositive(values.interval, 15, "interval") * 1000);
  const decimals = Math.round(readPositive(values.decimals, 18, "decimals"));
  return {
    address,
    rpc,
    intervalMs,
    once: values.once ?? false,
    decimals,
    json: values.json ?? false,
    config: { url: rpc, timeoutMs: DEFAULT_RPC.timeoutMs, retries: DEFAULT_RPC.retries },
  };
}

export function formatEvent(event: WatchEvent, options: CliOptions): string {
  if (options.json) {
    return JSON.stringify({
      index: event.index,
      at: event.current.at,
      wei: event.current.wei.toString(),
      deltaWei: event.deltaWei === null ? null : event.deltaWei.toString(),
      delta: event.deltaText,
    });
  }
  const stamp = new Date(event.current.at).toISOString();
  const balance = formatWei(event.current.wei, options.decimals);
  return `${stamp}  ${balance}  (${event.deltaText})`;
}

export async function main(argv: string[]): Promise<number> {
  let options: CliOptions | null;
  try {
    options = parseCli(argv);
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    return 2;
  }
  if (options === null) {
    console.log(HELP);
    return 0;
  }
  try {
    await watchAddress(
      {
        address: options.address,
        config: options.config,
        intervalMs: options.intervalMs,
        once: options.once,
        decimals: options.decimals,
      },
      (event) => {
        console.log(formatEvent(event, options as CliOptions));
      },
    );
    return 0;
  } catch (error) {
    console.error(`watch failed: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code;
  });
}
