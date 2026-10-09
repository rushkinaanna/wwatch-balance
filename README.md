# wwatch-balance

`wwatch` polls a JSON-RPC endpoint for a single address and prints each balance change with a timestamp. It defaults to a local stub node, so you can point it at a fake `eth_getBalance` server while wiring up a cron job.

## Quick start

```sh
node --experimental-strip-types src/cli.ts 0xabc0000000000000000000000000000000000001 \
  --rpc http://localhost:8545 --interval 15
```

Clone from https://github.com/rushkinaanna/wwatch-balance if you want the full history.

## Flags

| flag | value | default | notes |
| --- | --- | --- | --- |
| `<address>` | `0x` plus 40 hex chars | required | position argument |
| `--rpc` | url | `http://localhost:8545` | JSON-RPC endpoint |
| `--interval` | seconds | `15` | pause between polls |
| `--once` | flag | off | one reading, then exit |
| `--decimals` | integer | `18` | display precision |
| `--json` | flag | off | one JSON object per line |
| `--help` | flag | off | print usage, exit 0 |

## Exit codes

| code | meaning |
| --- | --- |
| 0 | clean run, including `--once` and `--help` |
| 1 | RPC unreachable after the built-in retries |
| 2 | bad arguments, such as a short address |

## Sample run

```sh
$ node --experimental-strip-types src/cli.ts 0xabc0000000000000000000000000000000000001 --once --json
{"index":0,"at":1730000000000,"wei":"1000000000000000000","deltaWei":null,"delta":"first reading"}
```

## How polling works

Each tick sends one `eth_getBalance` call with the `latest` tag, keeps the previous reading in memory, and prints the signed difference. A failed request is retried twice with a short backoff before the process gives up.

## Tests

```sh
node --experimental-strip-types --test tests/
```
