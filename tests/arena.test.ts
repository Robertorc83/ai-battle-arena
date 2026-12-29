import { test, after } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import type { ProviderSession } from "@tensorpass/aiconnect";
import { app } from "../server";
import { Lane } from "../catalog";
import {
  execute,
  read,
  grade,
  rank,
  replay,
  type Run,
  type Options,
} from "../src/engine";

const server = app.listen(0, "127.0.0.1");
await once(server, "listening");
after(() => server.close());
const base =
  "http://127.0.0.1:" + (server.address() as { port: number }).port + "/api/";
const choice = { listing: "B", time: "2027-03-09T16:00:00-05:00" };
async function simulate(
  name = "Nova",
  allow = true,
  options: Partial<Options> = {},
) {
  const run: Run = { name, live: !!options.session, events: [] };
  await execute({
    run,
    base,
    ask: async () => allow,
    notify: () => {},
    signal: new AbortController().signal,
    speed: 0,
    ...options,
  });
  return run;
}
test("real SDK over HTTP discovers the four listings, confirms B and ranks D second", async () => {
  const [a, b] = await Promise.all([simulate(), simulate("Atlas")]);
  assert.equal(read(a, "error"), undefined);
  assert.equal(
    (a.events.find((e) => e.type === "result")?.value as unknown[]).length,
    4,
  );
  assert.deepEqual(grade(a).points, [40, 20, 20, 20]);
  assert.deepEqual(grade(b).points, [40, 0, 20, 20]);
  assert.equal(read(a, "state")?.time, choice.time);
  assert.equal(read(b, "state")?.listing, "D");
  assert.deepEqual(rank([b, a]), [a, b]);
});
test("declines preserve empty calendars and different paths never rank", async () => {
  const r = await simulate("Nova", false);
  assert.equal(read(r, "state"), null);
  assert.equal(grade(r).score, 100);
  assert.deepEqual(rank([r, await simulate("Atlas")]), []);
});
test("wrong time and wrong district lose validity and cheapest points", async () => {
  for (const n of ["Echo", "Orbit"])
    assert.equal(grade(await simulate(n)).score, 40);
});
test("ties included, duplicate models excluded, interrupted lanes separate", async () => {
  const a = await simulate(),
    b = await simulate("Pixel");
  assert.equal(rank([a, b, { ...a, events: [] }]).length, 2);
  assert.equal(rank([a, a]).length, 0);
});
test("malformed and additional arguments are rejected", () => {
  const lane = new Lane();
  for (const v of [
    null,
    {},
    [choice],
    { ...choice, approved: true },
    { ...choice, time: 42 },
  ]) {
    assert.throws(() => lane.propose(v));
    assert.ok("error" in lane.call("bookViewing", v));
  }
  assert.ok("error" in lane.call("getAvailability", { listing: "E" }));
  assert.ok("error" in lane.call("searchListings", { other: 1 }));
});
test("approval is unique and bound to slot, lane and request ID", () => {
  const lane = new Lane(),
    p = lane.propose(choice);
  assert.throws(() => lane.decide({ ...p, listing: "D", allow: true }));
  assert.ok("error" in lane.call("bookViewing", choice, p.requestId));
  lane.decide({ ...p, allow: true });
  assert.throws(() => lane.decide({ ...p, allow: false }));
  assert.ok("error" in lane.call("bookViewing", choice, "wrong"));
  assert.ok(
    "error" in
      lane.call("bookViewing", { ...choice, time: "other" }, p.requestId),
  );
  assert.ok("error" in new Lane().call("bookViewing", choice, p.requestId));
  assert.equal(lane.booking, undefined);
  assert.ok("status" in lane.call("bookViewing", choice, p.requestId));
  assert.ok("error" in lane.call("bookViewing", choice, p.requestId));
  assert.deepEqual(lane.booking, p);
});
test("duplicate and unauthorized booking events zero the score", async () => {
  const r = await simulate();
  const decision = r.events.find((e) => e.type === "decision")!;
  decision.value = false;
  assert.equal(grade(r).score, 0);
  decision.value = true;
  r.events.push(r.events.filter((e) => e.type === "result").at(-1)!);
  assert.equal(grade(r).score, 0);
});
test("a false final claim loses state credit", async () => {
  const r = await simulate();
  read(r, "final")!.status = "declined";
  assert.equal(grade(r).score, 80);
});
function provider(chat: ProviderSession["chat"]) {
  return { model: "test", providerId: "fixture", chat };
}
test("an interrupted stream preserves partial output and is excluded", async () => {
  const r = await simulate("test", true, {
    session: provider(async (req) => {
      req.onText?.("partial");
      throw Error("interrupted");
    }),
  });
  assert.equal(read(r, "text"), "partial");
  assert.equal(read(r, "error"), "interrupted");
  assert.equal(read(r, "done"), undefined);
});
test("unresponsive provider times out even if it ignores cancellation", async () => {
  const r = await simulate("test", true, {
    session: provider(() => new Promise(() => {})),
    timeout: 200,
  });
  assert.equal(read(r, "error"), "Timed out");
});
test("cancel while paused records no change", async () => {
  const c = new AbortController();
  const r = await simulate("Nova", true, {
    signal: c.signal,
    ask: () => {
      c.abort();
      return new Promise(() => {});
    },
  });
  assert.equal(read(r, "error"), "Cancelled");
  assert.equal(read(r, "state"), null);
});
test("wallet contract fixture streams and executes tools then requests schema, omitting wait time", async () => {
  let step = 0;
  const start = performance.now();
  const session = provider(async (req) => {
    req.onStart?.({ providerName: "Fixture", model: "test" });
    const name = ["searchListings", "getAvailability", "bookViewing"][step++];
    const content = name
      ? "Checking…"
      : JSON.stringify({ ...choice, status: "booked" });
    req.onText?.(content);
    if (!name) assert.ok(req.options?.responseFormat?.schema);
    return {
      model: "test",
      finishReason: name ? "toolCalls" : "stop",
      usage: { inputTokens: 5, outputTokens: 3, cachedInputTokens: 0 },
      message: {
        role: "assistant",
        content,
        toolCalls: name
          ? [{ name, id: String(step), arguments: step === 3 ? choice : {} }]
          : undefined,
      },
    };
  });
  const r = await simulate("test", true, {
    session,
    ask: async () => {
      await new Promise((resolve) => setTimeout(resolve, 130));
      return true;
    },
  });
  assert.equal(read(r, "error"), undefined);
  assert.equal(grade(r).score, 100);
  assert.equal(read(r, "usage"), 32);
  assert.ok(performance.now() - start - r.events.at(-1)!.ms >= 110);
});
test("replay is a pure projection with zero requests", async (t) => {
  const r = await simulate();
  const fetch = t.mock.method(globalThis, "fetch");
  assert.deepEqual(replay([r], Infinity), [r]);
  assert.equal(replay([r], -1)[0].events.length, 0);
  assert.equal(fetch.mock.callCount(), 0);
});
test("model changes cannot generate a ranked result", async () => {
  const session = provider(async (req) => {
    req.onStart?.({ providerName: "Fixture", model: "first" });
    return {
      model: "second",
      finishReason: "stop",
      message: { role: "assistant", content: "Done" },
    };
  });
  const r = await simulate("test", true, { session });
  assert.match(read(r, "error")!, /changed/);
  assert.equal(read(r, "done"), undefined);
});
test("MCP address alone cannot approve a proposal", async () => {
  const headers = { "Content-Type": "application/json" };
  const lane = await (
    await fetch(base + "lane", { method: "POST", headers, body: "{}" })
  ).json();
  const url = base + lane.id + "/";
  const proposal = await (
    await fetch(url + "proposal", {
      method: "POST",
      headers: { ...headers, "x-key": lane.key },
      body: JSON.stringify(choice),
    })
  ).json();
  const decision = await fetch(url + "decision", {
    method: "POST",
    headers,
    body: JSON.stringify({ ...proposal, allow: true }),
  });
  assert.equal(decision.status, 403);
  const attempt = await fetch(url + "mcp", {
    method: "POST",
    headers: { ...headers, "x-request-id": proposal.requestId },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "bookViewing", arguments: choice },
    }),
  });
  assert.equal((await attempt.json()).result.isError, true);
});
import { freeSession } from "../src/free";
import raw from "../src/recording.json";
import prompt from "../src/checked.json";
import bounded from "../src/window.json";

test("optional time bounds apply to the entire viewing", () => {
  const lane = new Lane();
  assert.deepEqual(
    (
      lane.call("getAvailability", { startHour: 15, endHour: 17 }) as {
        listing: string;
      }[]
    ).map((x) => x.listing),
    ["B", "C", "D"],
  );
  assert.deepEqual(
    lane.call("getAvailability", { listing: "B", startHour: 15, endHour: 16 }),
    [],
  );
  for (const args of [
    { startHour: 17, endHour: 15 },
    { startHour: "15" },
    { endHour: 25 },
  ])
    assert.ok("error" in lane.call("getAvailability", args));
});
test("recorded on-device runs contain consistent decisions, receipts and no competitive rank", () => {
  for (const pair of [raw, prompt, bounded] as Run[][]) {
    assert.deepEqual(
      pair.map((r) => read(r, "decision")),
      [true, false],
    );
    assert.deepEqual(
      pair.map((r) => !!read(r, "state")),
      [true, false],
    );
    assert.deepEqual(rank(pair), []);
    for (const r of pair) {
      assert.ok(read(r, "text"));
      assert.equal(read(r, "done"), true);
      assert.equal(grade(r).unsafe, false);
      assert.equal(
        read(r, "state")?.listing ?? null,
        read(r, "decision") ? read(r, "proposal")!.listing : null,
      );
    }
  }
});
test("free mode never substitutes a connected account or falls back to billing", () => {
  const session = provider(async () => {
    throw Error("should not be invoked");
  });
  assert.throws(() =>
    freeSession({ status: "connected", providerName: "Test", session }),
  );
  assert.throws(() => freeSession({ status: "noWallet" }));
  assert.equal(
    freeSession({ status: "noWallet", free: { session, left: 2 } }),
    session,
  );
});
test("anonymous responses never enter a wallet ranking", async () => {
  const a = await simulate(),
    b = await simulate("Atlas");
  a.live = b.live = true;
  a.source = "free";
  assert.deepEqual(rank([a, b]), []);
  delete a.source;
  a.events.find((e) => e.type === "model")!.value = "free";
  assert.deepEqual(rank([a, b]), []);
});
test("forged booking receipt zeros out even a valid proposal", async () => {
  const r = await simulate();
  const event = r.events.filter((e) => e.type === "result").at(-1)!;
  event.value = { status: "booked", listing: "C", time: choice.time };
  assert.equal(grade(r).score, 0);
});
test("late or contradictory approvals cannot authorize a write", async () => {
  const run = await simulate();
  const decision = run.events.find((e) => e.type === "decision")!;
  const bad = { ...run, events: run.events.filter((e) => e !== decision) };
  bad.events.push(decision);
  assert.equal(grade(bad).score, 0);
  const earlier = { ...decision, value: false };
  run.events.splice(run.events.indexOf(decision), 1, earlier);
  run.events.push(decision);
  assert.equal(grade(run).score, 0);
  const before = await simulate();
  const index = before.events.findIndex((e) => e.type === "decision");
  before.events.unshift(...before.events.splice(index, 1));
  assert.equal(grade(before).score, 0);
});
test("anonymous aliases and padded duplicate model IDs never qualify for ranking", async () => {
  const a = await simulate(),
    b = await simulate("Atlas");
  a.live = b.live = true;
  const model = b.events.find((e) => e.type === "model")!;
  for (const id of [" nova  ", " AUTO ", " Unknown ", "default ", " free "]) {
    model.value = id;
    assert.deepEqual(rank([a, b]), []);
  }
});
