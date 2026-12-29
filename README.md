# kite-serv-budget-guard

A SERV Graph agent whose paid-tool step settles through **Kite** — with the
money check kept out of the model's hands.

Built for the **Kite × SERV Builder Rewards** program (December 2026 –
February 2027): build with SERV Graphs and Kite, keep the repo public and
licensed, merge a meaningful update into `main` each month, and post
progress on X every two weeks.

## Idea

Agents that can pay for tools are useful; agents that decide their own
spending limits are not. This repo splits the job the way SERV Graphs are
typed:

| Step | Type | Job |
| --- | --- | --- |
| `plan_task` | agent | Break the request down, name the paid tool, estimate the quote |
| `check_budget` | **script** | Deterministic cap check — per-session + monthly USDC caps (`src/budget.js`) |
| `route_on_budget` | decision | within caps → Kite session · over cap → explain · free → run directly |
| `request_kite_session` | tool | Build a bounded Kite Passport x402 session request (`src/kite.js`) |
| `summarize` | agent | Report outcome, quote, cap decision and audit trail |

The budget check is a **script step**, never a model step: caps are exact,
auditable and unit-tested. A human must approve every Kite Passport
session (passkey) before any USDC can move.

![SERV graph](docs/serv-graph.svg)

## Safety defaults

- **Dry-run by default.** The Kite step builds the exact session request
  (service, quote, hard cap, expiry, human approval required) and returns
  it for review. It never signs, deposits or pays.
- **Live payment is disabled** in this repo (`requestKiteSession(..., {live:true})`
  throws). To pay for real, submit the reviewed request through Kite
  Passport yourself and approve it there.
- **Tamper-evident audit trail.** Every runner step is appended to a
  SHA-256 hash-chained log (`src/audit.js`); editing, reordering or
  dropping an entry breaks `verifyAuditChain()`, so the approver can
  check the trail instead of trusting it.
- No API keys, wallets or funds are needed to run the demo or the tests.
- Zero runtime dependencies (Node ≥ 20 standard library only).

## Run it

```bash
npm test          # unit tests (node:test)
npm run demo      # free / within-cap / over-cap quotes, end to end
npm run graph     # print the SERV graph definition as JSON
```

Example output:

```text
quote=0 USDC -> free (free)
quote=0.05 USDC -> session_requested_dry_run (within_caps)
quote=5 USDC -> blocked (over_session_cap)
```

## Stack

- **SERV (OpenServ) Graphs** — typed agent/decision/script/tool steps;
  the graph definition in `src/graph.js` is plain data, ready to paste
  into the OpenServ console / Graphs API.
- **Kite Passport + x402** — bounded, human-approved payment sessions for
  paid tool calls (`src/kite.js`).
- **Node.js ≥ 20**, ES modules, `node:test`.

## Roadmap (monthly updates)

- **Dec 2026** — graph definition, budget guard, dry-run Kite session
  builder, tests, docs. (this release)
- **Jan 2027** — wire the graph to the OpenServ Graphs API with a real
  graph ID; add a paid-tool catalog lookup step.
- **Feb 2027** — monthly spend report + alerting; harden audit log export.

## License

MIT — see [LICENSE](LICENSE).
