import { chromium } from "playwright";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
try {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  page.setDefaultTimeout(6000);
  const screen = page.locator("#loading-screen");
  const root = "http://127.0.0.1:4100";
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  async function during(endpoint, action, fail = false) {
    const pause = Promise.withResolvers();
    const pattern = "**/api/v1/" + endpoint;
    await page.route(
      pattern,
      async (route) => {
        await pause.promise;
        if (fail)
          await route.fulfill({
            status: 503,
            json: { message: "Demo failure" },
          });
        else await route.continue();
      },
      { times: 1 },
    );
    const request = page.waitForRequest(pattern);
    try {
      await action();
      await request;
      await screen.waitFor({ state: "visible" });
      await screen.locator("img").evaluate((img) => img.decode());
      assert.equal(await screen.getAttribute("aria-hidden"), null);
      if (endpoint === "config" && !fail)
        await page.screenshot({ path: "data/loading.png" });
    } finally {
      pause.resolve();
    }
    await screen.waitFor({ state: "hidden" });
  }
  await during("config", () =>
    page.goto(root, { waitUntil: "domcontentloaded" }),
  );
  await page.getByRole("button", { name: "account", exact: true }).click();
  await page.getByRole("button", { name: "Finance", exact: true }).click();
  await page.getByLabel("Demo password").fill("MuseDemo2026");
  await during("state", () =>
    page.getByRole("button", { name: "Sign in", exact: true }).click(),
  );
  await page.getByLabel("Payment status").waitFor();
  await during("payments", () =>
    page.getByLabel("Payment status").selectOption("review"),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await during(
    "payments",
    () => page.getByLabel("Payment status").selectOption("paid"),
    true,
  );
  await page.getByRole("alert").filter({ hasText: "Demo failure" }).waitFor();
  await during(
    "config",
    () => page.reload({ waitUntil: "domcontentloaded" }),
    true,
  );
  await page.getByRole("button", { name: "Try again" }).waitFor();
  assert.deepEqual(errors, []);
  console.log("PASS logo loading and recovery");
} finally {
  await browser.close();
}
