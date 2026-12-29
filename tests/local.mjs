import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  p.on("pageerror", console.error);
  p.setDefaultTimeout(45000);
  await p.goto("http://127.0.0.1:4318/");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Live");
  await click("On device");
  await click("Run model");
  await click("Approve");
  await p.getByText("Complete", { exact: true }).waitFor();
  console.log(await p.locator("article").innerText());
  assert.equal(await p.locator(".state").count(), 1);
  assert.equal(await p.locator("article details").count(), 5);
  await p.screenshot({ path: "docs/on-device.png", fullPage: true });
} finally {
  await b.close();
}
