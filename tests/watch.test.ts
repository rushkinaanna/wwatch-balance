import test from "node:test";
import assert from "node:assert/strict";

import { formatWei, hexToWei } from "../src/rpc.ts";
import { describeDelta } from "../src/watch.ts";
import { parseCli } from "../src/cli.ts";

const ADDRESS = "0x" + "ab".repeat(20);

test("hexToWei reads a hex quantity", () => {
  assert.equal(hexToWei("0x1"), 1n);
  assert.equal(hexToWei("0xde0b6b3a7640000"), 1_000_000_000_000_000_000n);
});

test("formatWei trims trailing zeros", () => {
  assert.equal(formatWei(1_500_000_000_000_000_000n), "1.5");
  assert.equal(formatWei(0n), "0");
  assert.equal(formatWei(-2_000_000_000_000_000_000n), "-2");
});

test("describeDelta names the first reading", () => {
  assert.equal(describeDelta(null, 18), "first reading");
  assert.equal(describeDelta(0n, 18), "no change");
  assert.equal(describeDelta(1_000_000_000_000_000_000n, 18), "+1");
  assert.equal(describeDelta(-1_000_000_000_000_000_000n, 18), "-1");
});

test("parseCli defaults the rpc url", () => {
  const options = parseCli([ADDRESS]);
  assert.ok(options);
  assert.equal(options.rpc, "http://localhost:8545");
  assert.equal(options.intervalMs, 15000);
  assert.equal(options.once, false);
  assert.equal(options.decimals, 18);
});

test("parseCli reads explicit flags", () => {
  const options = parseCli([ADDRESS, "--rpc", "http://127.0.0.1:9000", "--interval", "5", "--once"]);
  assert.ok(options);
  assert.equal(options.rpc, "http://127.0.0.1:9000");
  assert.equal(options.intervalMs, 5000);
  assert.equal(options.once, true);
});

test("parseCli rejects a short address", () => {
  assert.throws(() => parseCli(["0xabc"]), /bad address/);
});
