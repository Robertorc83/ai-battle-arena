// Browser-only transport fixture. No provider requests, no saved benchmark data.
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "chrome",
});
try {
  const p = await browser.newPage();
  p.setDefaultTimeout(6000);
  const url = process.env.URL || "http://127.0.0.1:4317/";
  await p.route("**/*", (route) =>
    route.request().url().startsWith(new URL(url).origin)
      ? route.continue()
      : route.abort(),
  );
  await p.addInitScript(() => {
    let account = 0;
    window.chatCount = 0;
    window.aiwallet = {
      isAIWallet: true,
      host: "extension",
      onLink: (listener) => {
        window.switchAccount = () =>
          listener({
            connected: true,
            providerName: "Changed",
            model: "changed",
          });
        return () => {};
      },
      request: async (method, params, event) => {
        if (method === "status") return { connected: false };
        if (method === "connect")
          return {
            connected: true,
            model: "fixture-" + ++account,
            providerName: "Test",
          };
        if (method !== "chat") throw Error("unexpected request");
        window.chatCount++;
        const model = "fixture-" + account;
        event({ kind: "start", providerName: "Test", model });
        const step = params.messages.filter((m) => m.role === "tool").length;
        const name = ["searchListings", "getAvailability", "bookViewing"][step];
        const slot = { listing: "B", time: "2027-03-09T16:00:00-05:00" };
        const content = name
          ? "Fixture stream. "
          : JSON.stringify({ ...slot, status: "declined" });
        event({ kind: "text", delta: content });
        return {
          model,
          finishReason: name ? "toolCalls" : "stop",
          message: {
            role: "assistant",
            content,
            toolCalls: name
              ? [{ id: "c" + step, name, arguments: step === 2 ? slot : {} }]
              : undefined,
          },
        };
      },
    };
  });
  await p.goto(url);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Live");
  for (let n = 1; n <= 2; n++) {
    await click("Connect wallet");
    await click("Run lane " + n);
    await click("Decline");
    await p
      .getByText("Complete", { exact: true })
      .nth(n - 1)
      .waitFor();
    if (n === 1) {
      const calls = await p.evaluate(() => window.chatCount);
      await click("Replay");
      await click("Return to round");
      assert.equal(await p.evaluate(() => window.chatCount), calls);
      assert.equal(await p.getByText("Complete", { exact: true }).count(), 1);
    }
  }
  assert.equal(await p.getByText("#1 Tie", { exact: false }).count(), 2);
  assert.equal(await p.getByText("0 bookings", { exact: false }).count(), 2);
  await click("Reset");
  await click("Connect wallet");
  await click("Run lane 1");
  await p.getByRole("button", { name: "Approve", exact: true }).waitFor();
  const before = await p.evaluate(() => window.chatCount);
  await p.evaluate(() => window.switchAccount());
  await p
    .getByRole("alert")
    .filter({ hasText: "Wallet session changed" })
    .waitFor();
  assert.equal(await p.getByText("0 bookings", { exact: false }).count(), 1);
  assert.equal(await p.getByRole("button", { name: "Approve" }).count(), 0);
  assert.equal(await p.evaluate(() => window.chatCount), before);
  console.log(
    "Session switch stopped pending booking without another provider call",
  );
  console.log(
    "SDK transport fixture passed · two sequential accounts · matching refusals · tied",
  );
} finally {
  await browser.close();
}
