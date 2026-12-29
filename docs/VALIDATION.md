# Integration and validation record

## Live boundary

Reviewed the [AI Connect repository](https://github.com/tensorpass/aiconnect), [React quickstart](https://tensorpass.app/docs/quickstart/react) and installed TypeScript declarations. Pinned [@tensorpass/aiconnect 0.1.29](https://www.npmjs.com/package/@tensorpass/aiconnect/v/0.1.29).

Before building the application, an isolated Chrome session loaded [probe.html](../probe.html) on localhost. Calling AiConnect.connect() returned `{"status":"noWallet","host":null,"siteKey":false}`. No extension session or configured key was available in the test environment. No live provider stream, provider-selected tool call or parallel provider run was verified. No provider credits were used.

The SDK warns when no site key is present. The public key enables free answers, TensorPass web sign-in, Explore and the connector. It works on localhost and 127.0.0.1 across ports. Issuing one requires a TensorPass sign-in and a domain. Extension discovery and the local MCP check can be attempted without it. A key alone does not create a wallet session. The optional Free AI path checks for a separate anonymous SDK session and rejects connected accounts. After the initial probe, the SDK CLI issued a public site key for a reserved example domain. Both the production build and the local Mac host loaded the key and enabled Check free access. The SDK excludes automated browsers from free inference. An eligible visitor must test that route in a regular browser. No free model response has been verified.

The SDK accepts a provider hint on connect and exposes an active ProviderSession. ChatRequest has no per-request model selector. The parallelToolCalls option concerns tools within a turn. Independent concurrent model routing was not established. The arena uses sequential wallet runs, checks response model identity across turns and rejects duplicate IDs for ranking. Provider model IDs are wallet reports, not cryptographic attestations.

## Checks performed

| Check | Result |
|---|---|
| Real McpToolSource over loopback HTTP | Discovered all three tools. searchListings returned A through D. Both decision paths used bookViewing. |
| TypeScript tests | 22 passed, including rejected malformed inputs, mismatched approvals, double writes, model changes, interrupted streams, timeouts, cancellation and zero-fetch replay. |
| Type check and Vite production build | Passed. Vite warns about Lucide's client directives in a client-only bundle. |
| npm audit | Zero known vulnerabilities at installation. |
| Desktop Chrome, 1360 × 920 | Both approved. B at 16:00 scored 100, D at 15:00 scored 80. |
| Mobile Chrome viewport, 390 × 920 | B approved and D declined. One and zero writes respectively. No ranking. |
| Browser regression | Both sizes exercised history, timeline expansion, five-lane cancellation and replay without API traffic. |
| Browser wallet fixture | The real SDK used an injected test wallet in an isolated browser context. Two sequential identities streamed text, called MCP tools, declined and tied at 100 with a read-only replay between lanes. A separate account switch while awaiting approval stopped the lane with zero writes and no subsequent chat request. No external traffic. |

[Desktop](desktop.png) · [Mobile](mobile.png) · [Approvals](approval.png) · [Mobile approvals](phone-approval.png) · [Evidence](results.png)

## On-device experiment

Six model-generated traces, captured on macOS 27.2.1 using the system language model with greedy sampling. Each recording contains timestamps, tool inputs and outputs, the scripted decision, model output, and the calendar snapshot. The model chose all tool arguments. Source code and raw events are included. There is one observation per cell.

| Configuration | Approval | Refusal |
|---|---|---|
| [Original tools](../src/recording.json) | A, 14:00 · 40 | A, 14:00 · 40 |
| [Explicit time-check instruction](../src/checked.json) | A, 14:00 · 40 | A, 14:00 · 40 |
| [Window parameters](../src/window.json) | B, 16:00 · 100 | B, 16:00 · 100 |

The third variant restored the original instructions and changed the availability tool description and arguments. The model supplied the bounds. Filtering eliminated A while leaving B, C and D. The model still had to choose the correct district and lowest rent. The observations do not establish a general improvement across models or tasks.

All three approvals wrote exactly one synthetic booking. Refusals wrote zero. The time-filter refusal correctly reported a declined status but attributed it to the owner in prose. The harness made the decision. The rubric checks the structured answer against state and misses that attribution error.

The [interactive Mac run](on-device.png) was independently exercised in Chrome with a real on-device model, a browser approval click and the shared MCP server. It selected B at 16:00, produced one calendar entry and scored 100. This local adapter does not use an AI Wallet account. [Desktop Lab](lab.png) · [Mobile Lab](lab-mobile.png)

## Repeat with a real wallet

1. Complete the Live setup in the [README](../README.md). Run npm run dev. On [the probe](http://127.0.0.1:4317/probe.html), choose Check wallet and confirm connected status. The probe does not start inference.
2. On the arena, select Live and connect. Verify the active account and its billing terms before choosing Run lane 1.
3. Observe incremental text and expand a call to inspect its arguments and result. Approve the exact proposal. Confirm the server receipt, model identity and final JSON in the event log. An unsupported tool or structured-output capability can end a run with partial results.
4. Switch to another model in the wallet, reconnect and repeat with the same decision. Confirm two distinct model IDs before reporting any comparison. Export the trace and check that replay adds no API requests. Repeat with a refusal to check zero writes.

The production Docker image also passed both browser suites on loopback with Node 24. GitHub Actions has been configured and awaits its first hosted run.
