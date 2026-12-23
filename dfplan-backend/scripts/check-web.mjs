import { chromium } from "playwright";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { join } from "node:path";
const server = createServer(async (req, res) => {
  const file =
    new URL(req.url, "http://localhost").pathname.slice(8) || "index.html";
  if (!/^[\w.-]+\.(html|svg|css|js)$/.test(file))
    return res.writeHead(404).end();
  try {
    const body = await readFile(join(process.argv[2], file));
    res.setHeader(
      "Content-Type",
      {
        html: "text/html;charset=utf-8",
        svg: "image/svg+xml",
        js: "text/javascript",
        css: "text/css",
      }[file.split(".").at(-1)],
    );
    res.end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((r) => server.listen(0, "127.0.0.1", r));
const url = "http://127.0.0.1:" + server.address().port + "/dfplan/";
let browser;
try {
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || undefined,
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
    ],
  });
  const page = await browser.newPage({ viewport: { width: 360, height: 740 } });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  page.setDefaultTimeout(5000);
  await page.route("https://**", (r) => r.abort());
  await page.goto(url + "#interview");
  await page.waitForSelector(".login-card");
  assert.equal(
    await page
      .locator('[data-cmd="navigate"],[data-cmd="voice-open"],.mobile-tabs')
      .count(),
    0,
  );
  console.log(
    "Gate resources",
    await page.evaluate(() =>
      performance
        .getEntriesByType("resource")
        .map((e) => e.name.split("/").at(-1)),
    ),
  );
  await page.goto(url + "?demo=1");
  const tabs = page.locator(".mobile-tabs");
  for (const width of [360, 390]) {
    await page.setViewportSize({ width, height: width === 360 ? 740 : 844 });
    await tabs.locator('[data-view="digitization"]').click();
    assert.equal(
      await page
        .locator(".capture-budget")
        .evaluate((el) => getComputedStyle(el).position),
      "static",
    );
    const heights = await tabs
      .locator("span")
      .evaluateAll((nodes) => nodes.map((n) => n.offsetHeight));
    console.log(width, heights, (await tabs.boundingBox()).height);
    assert.equal(heights.length, 5);
    assert.ok(Math.max(...heights) < 30);
    await page.getByText("核实照片信息", { exact: true }).click();
    await tabs.locator('[data-view="overview"]').click();
  }
  await page.locator(".focus-action").first().click();
  assert.ok(!(await page.locator('[name="titleEn"]').isVisible()));
  await page.locator('[name="next"]').fill("测试");
  await page.locator('dialog button[type="submit"]').click();
  await page.waitForSelector("dialog", { state: "detached" });
  assert.match(
    await page.locator("[data-live-message]").innerText(),
    /更新行动/,
  );
  const action = (name) =>
    page
      .locator('[data-recording="' + name + '"]')
      .first()
      .click();
  const open = () => tabs.locator('[data-cmd="voice-open"]').click();
  await open();
  await page.locator("[data-recording-consent]").check();
  await action("start");
  await page.waitForSelector('[data-recording-state="recording"]');
  await page.waitForTimeout(1700);
  await action("done");
  await page.waitForTimeout(450);
  await page.reload();
  await open();
  await action("review");
  await page.waitForSelector(".recording-clip audio");
  assert.ok(
    await page
      .locator("audio")
      .first()
      .evaluate((el) => !!el.src),
  );
  await action("dismiss");
  await action("reset");
  await action("confirm-reset");
  await page.reload();
  await open();
  await page.waitForSelector('[data-recording="review"]');
  assert.ok(await page.locator('[data-recording="review"]').isDisabled());
  await page.locator("[data-recording-consent]").check();
  await action("start");
  await page.waitForSelector('[data-recording-state="recording"]');
  await page.waitForTimeout(1750);
  await page.reload();
  await open();
  await action("review");
  await page.waitForSelector(".recording-clip audio");
  assert.deepEqual(errors, []);
  console.log("Passed editor, recording, reload and reset");
} finally {
  await browser?.close();
  server.close();
}
