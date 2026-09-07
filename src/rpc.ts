import { setTimeout as sleep } from "node:timers/promises";

export type RpcConfig = {
  url: string;
  timeoutMs: number;
  retries: number;
};

export type BalanceReading = {
  wei: bigint;
  blockTag: string;
  at: number;
};

export const DEFAULT_RPC: RpcConfig = {
  url: "http://localhost:8545",
  timeoutMs: 4000,
  retries: 2,
};

export function hexToWei(hex: string): bigint {
  const trimmed = hex.trim();
  if (!/^0x[0-9a-fA-F]+$/.test(trimmed)) {
    throw new Error(`not a hex quantity: ${trimmed}`);
  }
  return BigInt(trimmed);
}

export function formatWei(wei: bigint, decimals = 18): string {
  const negative = wei < 0n;
  const value = negative ? -wei : wei;
  const base = 10n ** BigInt(decimals);
  const whole = value / base;
  const rest = value % base;
  const frac = rest.toString().padStart(decimals, "0").replace(/0+$/, "");
  const sign = negative ? "-" : "";
  return frac.length > 0 ? `${sign}${whole}.${frac}` : `${sign}${whole}`;
}

type RpcPayload = {
  result?: string;
  error?: { message?: string };
};

export async function fetchBalance(address: string, config: RpcConfig): Promise<BalanceReading> {
  let lastError = "unknown error";
  for (let attempt = 0; attempt <= config.retries; attempt += 1) {
    try {
      const response = await fetch(config.url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "eth_getBalance",
          params: [address, "latest"],
        }),
        signal: AbortSignal.timeout(config.timeoutMs),
      });
      if (!response.ok) {
        throw new Error(`rpc http ${response.status}`);
      }
      const payload = (await response.json()) as RpcPayload;
      if (payload.error) {
        throw new Error(payload.error.message ?? "rpc error");
      }
      if (typeof payload.result !== "string") {
        throw new Error("rpc result missing");
      }
      return { wei: hexToWei(payload.result), blockTag: "latest", at: Date.now() };
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
      if (attempt < config.retries) {
        await sleep(250 * (attempt + 1));
      }
    }
  }
  throw new Error(`balance lookup failed: ${lastError}`);
}
