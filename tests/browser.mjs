import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const root = "http://127.0.0.1:4100";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
});
const p = await browser.newPage({ viewport: { width: 1360, height: 960 } });
p.setDefaultTimeout(6500);
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (msg) => {
  if (msg.type() === "error") console.log(msg.text().slice(0, 180));
});
p.on("dialog", (d) => d.accept("Test review"));
const click = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
async function signIn() {
  await p.getByLabel("Demo password").fill("MuseDemo2026");
  await click("Sign in");
}
mkdirSync("data", { recursive: true });
async function screenshot(name) {
  await p.waitForTimeout(400);
  await p.screenshot({ path: "data/" + name + ".png" });
  assert(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
}
try {
  const post = async (who, path, data, type = "application/json") => {
    const r = await p.request.post(root + "/api/v1/" + path, {
      headers: { Authorization: "Bearer " + who, "Content-Type": type },
      data,
    });
    assert.equal(r.status(), 200);
    return r.json();
  };
  await post("admin", "coupon", {
    code: "TEST10",
    percent: 10,
    active: true,
    expires: Date.now() + 3600000,
  });
  const { readFileSync } = await import("node:fs");
  const image = await post(
    "artist",
    "upload/product",
    readFileSync("web/public/0.webp"),
    "image/webp",
  );
  await post("artist", "product", {
    image: image.id,
    name: "Pending sample",
    category: "Decor",
    style: "Minimal",
    stock: 1,
    price: 100,
    description: "Moderation test",
  });
  await p.goto(root);
  await p.getByText("Explore Our Collection").waitFor();
  await screenshot("home");
  await p.setViewportSize({ width: 390, height: 844 });
  await screenshot("mobile");
  await click("Explore Our Collection");
  await screenshot("shop");
  await click("account");
  await click("Customer");
  await p.getByLabel("Demo password").fill("111111");
  await click("Sign in");
  await p.getByText("Check the demo password and try again.").waitFor();
  await signIn();
  await p.getByText("Account settings").waitFor();
  const form = p.locator("form").filter({ hasText: "Demo profile" });
  await form.getByLabel("Name", { exact: true }).fill("Test Profile");
  await form.getByLabel("Phone number").fill("+919000000099");
  await form.getByLabel("Email").fill("new@example.test");
  await form.getByLabel("Delivery address").fill("Sample Street, Demo City");
  await click("Save changes");
  await p.getByText("Profile saved").waitFor();
  await p.reload();
  await form.waitFor();
  assert.equal(
    await form.getByLabel("Phone number").inputValue(),
    "+919000000099",
  );
  assert.equal(await form.getByLabel("Email").inputValue(), "new@example.test");
  assert.equal(
    await form.getByLabel("Name", { exact: true }).inputValue(),
    "Test Profile",
  );
  assert.equal(
    await form.getByLabel("Delivery address").inputValue(),
    "Sample Street, Demo City",
  );
  await click("chat");
  await p
    .getByRole("button", { name: /Aditi Kulkarni/ })
    .first()
    .click();
  const attachment = p.getByLabel("Chat image");
  await attachment.setInputFiles({
    name: "file.txt",
    mimeType: "text/plain",
    buffer: Buffer.from("test"),
  });
  await p.getByText("Choose a JPEG, PNG or WebP image.").waitFor();
  await attachment.setInputFiles({
    name: "file.png",
    mimeType: "image/png",
    buffer: Buffer.alloc(5242881),
  });
  await p.getByText("Choose a nonempty image up to 5 MiB.").waitFor();
  await click("cart");
  await click("Remove");
  await p.getByText("Your cart is empty").waitFor();
  await click("Shop");
  await click("Floral Painting");
  await click("Add to Cart");
  await p.getByLabel("Coupon code").fill("test10");
  await click("Apply");
  await p.getByText("₹2,249.1", { exact: true }).waitFor();
  await click("Proceed to Checkout");
  await p.getByText("₹2,249.1", { exact: true }).waitFor();
  await p.locator("textarea").fill("Demo address, Test Town 400001");
  await click("Save address");
  await p.getByText("Address saved").waitFor();
  await click("Place order · UPI");
  await p.locator('[name="utr"]').fill("123456789123");
  await click("Submit for verification");
  await p.getByText("Verification pending").first().waitFor();
  await screenshot("orders");
  await click("account");
  await click("Sign out");
  await click("account");
  await click("Admin");
  await signIn();
  await p.getByRole("heading", { name: "Admin Dashboard" }).waitFor();
  assert.equal(await p.locator("header nav, footer").count(), 0);
  await click("Products");
  await p.getByText("Pending sample").waitFor();
  await p
    .getByText("Pending sample")
    .locator("..")
    .getByRole("button", { name: "Approve" })
    .click();
  await p
    .getByText("Pending sample")
    .locator("..")
    .getByText("approved", { exact: true })
    .waitFor();
  await click("Payments");
  await p.getByLabel("Payment status").selectOption("review");
  await p.getByLabel("Filter records").fill("123456789123");
  await p.locator('[name="bankRef"]').fill("123456789123");
  await p.locator('[name="amount"]').fill("2249.10");
  await p.locator('[name="reason"]').fill("Test fixture");
  await click("Confirm credit");
  await p.getByText("No matches in loaded payments").waitFor();
  await p.setViewportSize({ width: 1320, height: 880 });
  await click("Dashboard");
  await screenshot("admin");
  await click("account");
  await click("Sign out");
  await click("account");
  await click("Artist");
  await signIn();
  await p.getByRole("heading", { name: "Artist Dashboard" }).waitFor();
  await click("Earnings");
  await p.getByText("Estimated earnings").waitFor();
  await click("Custom requests");
  await p.getByText(/sage green/).waitFor();
  await click("Orders");
  await p.locator("details").first().locator("summary").click();
  await click("Mark preparing");
  await p.getByRole("button", { name: "Mark shipped" }).waitFor();
  await screenshot("artist");
  await click("Play logo");
  const player = p.getByRole("dialog", { name: "Logo animation" });
  await player.locator("img").evaluate((img) => img.decode());
  await p.waitForTimeout(2150);
  await screenshot("logo");
  await click("Replay");
  await click("Close");
  for (const [role, name, path] of [
    ["Finance", "Payments", "manage/payments"],
    ["Admin", "Dashboard", "manage/dashboard"],
    ["Customer", "My orders", "orders"],
    ["Visitor", "Home", "home"],
  ]) {
    await click("All pages");
    await p
      .getByRole("dialog")
      .locator("section")
      .filter({ has: p.getByRole("heading", { name: role, exact: true }) })
      .getByRole("button", { name, exact: true })
      .click();
    if (role !== "Visitor") await signIn();
    await p.waitForURL(root + "/" + path);
    await p.getByText("Local · " + role, { exact: true }).waitFor();
    await p.locator('main[aria-busy="false"]').waitFor();
    assert(!(await p.getByText("Access restricted").count()));
    if (role === "Finance" || role === "Admin") {
      assert.equal(await p.locator("header nav, footer").count(), 0);
      if (role === "Finance")
        await p.getByText("Customer reference · 880000001007").waitFor();
      await click("account");
      await p.getByText("Account settings").waitFor();
      assert.equal(await p.getByText("Delivery address").count(), 0);
      await p.goto(root + "/shop");
      await p.waitForURL(root + "/" + path);
    }
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS Chromium local storefront, cart, order, payment review, layouts",
  );
} catch (e) {
  console.log(errors, await p.locator("body").innerText());
  throw e;
} finally {
  await browser.close();
}
