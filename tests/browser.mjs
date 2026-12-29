import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "chrome" });
try {
  for (const width of [1360, 390]) {
    const p = await b.newPage({ viewport: { width, height: 920 } });
    p.setDefaultTimeout(9000);
    p.on("pageerror", (err) => console.error(err));
    let requests = 0;
    p.on("request", (r) => {
      if (r.url().includes("/api/")) requests++;
    });
    await p.goto(process.env.URL || "http://127.0.0.1:4317/");
    const button = (name) => p.getByRole("button", { name, exact: true });
    await button("Start battle").waitFor();
    await p.evaluate(() => document.fonts.ready);
    const shot = (name) =>
      p.screenshot({ fullPage: true, path: "docs/" + name + ".png" });
    await shot(width === 390 ? "mobile" : "desktop");
    await button("Start battle").click();
    await button("Approve").nth(1).waitFor();
    await shot(width === 390 ? "phone-approval" : "approval");
    await button("Approve").first().click();
    await button(width === 390 ? "Decline" : "Approve")
      .last()
      .click();
    await button("Replay").waitFor();
    console.log(
      width,
      await p.locator(".notice").innerText(),
      await p.locator(".state").allTextContents(),
    );
    assert.deepEqual(await p.locator(".grade b").allTextContents(), [
      "100 / 100",
      "80 / 100",
    ]);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    await p.getByText("Why apartment B wins").click();
    await p.getByText("getAvailability", { exact: false }).first().click();
    if (width > 400) await shot("results");
    const before = requests;
    await button("Replay").click();
    await button("Replay").waitFor();
    assert.equal(requests, before);
    await button("History").click();
    await p.locator("dialog .history").first().waitFor();
    await button("Close").click();
    await button("Reset").click();
    for (let i = 0; i < 3; i++) await button("Add lane").click();
    assert.equal(await p.locator("article").count(), 5);
    await button("Start battle").click();
    await button("Approve").nth(4).waitFor();
    await button("Stop").click();
    await button("Replay").waitFor();
    assert.equal(await p.getByRole("alert").count(), 5);
    await button("Lab").click();
    assert.equal(await p.locator(".tabs .selected").innerText(), "Lab");
    await p.evaluate(() =>
      Promise.all(document.getAnimations().map((a) => a.finished)),
    );
    await shot(width === 390 ? "lab-mobile" : "lab");
    const previous = requests;
    await button("Declined").click();
    await button("Inspect traces").click();
    assert.deepEqual(await p.locator(".grade b").allTextContents(), [
      "40 / 100",
      "100 / 100",
    ]);
    await p.getByRole("slider").press("Home");
    assert.equal(await p.locator(".state").count(), 0);
    await p.getByRole("slider").press("End");
    assert.equal(await p.locator(".state").count(), 2);
    assert.equal(requests, previous);
    assert.equal(
      await p.evaluate(() => document.documentElement.scrollWidth),
      width,
    );
    await button("Live").click();
    await button("Free AI").click();
    assert.equal(await p.locator("article").count(), 1);
    await p.close();
  }
} finally {
  await b.close();
}
