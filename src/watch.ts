import { setTimeout as sleep } from "node:timers/promises";

import { fetchBalance, formatWei, type BalanceReading, type RpcConfig } from "./rpc.ts";

export type WatchPlan = {
  address: string;
  config: RpcConfig;
  intervalMs: number;
  once: boolean;
  decimals: number;
};

export type WatchEvent = {
  index: number;
  current: BalanceReading;
  previous: BalanceReading | null;
  deltaWei: bigint | null;
  deltaText: string;
};

export type SleepFn = (ms: number) => Promise<unknown>;

export function describeDelta(deltaWei: bigint | null, decimals: number): string {
  if (deltaWei === null) {
    return "first reading";
  }
  if (deltaWei === 0n) {
    return "no change";
  }
  const magnitude = deltaWei > 0n ? deltaWei : -deltaWei;
  const sign = deltaWei > 0n ? "+" : "-";
  return `${sign}${formatWei(magnitude, decimals)}`;
}

export function buildEvent(
  index: number,
  current: BalanceReading,
  previous: BalanceReading | null,
  decimals: number,
): WatchEvent {
  const deltaWei = previous === null ? null : current.wei - previous.wei;
  return {
    index,
    current,
    previous,
    deltaWei,
    deltaText: describeDelta(deltaWei, decimals),
  };
}

export async function watchAddress(
  plan: WatchPlan,
  emit: (event: WatchEvent) => void,
  sleepFn: SleepFn = (ms: number) => sleep(ms),
): Promise<number> {
  let previous: BalanceReading | null = null;
  let index = 0;
  for (;;) {
    const current = await fetchBalance(plan.address, plan.config);
    emit(buildEvent(index, current, previous, plan.decimals));
    previous = current;
    index += 1;
    if (plan.once) {
      return index;
    }
    await sleepFn(plan.intervalMs);
  }
}
