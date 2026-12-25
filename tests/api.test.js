import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import request from "supertest";
import { app } from "../api/main.js";
import { seed } from "../api/seed.js";
import { db, ref, read, local } from "../api/store.js";
assert(local);
before(seed);
after(() => db.terminate());
const buyer = "customer",
  other = "buyer2";
const call = (who, path, data = {}) =>
  request(app)
    .post("/api/v1/" + path)
    .set("Authorization", "Bearer " + who)
    .send(data);
async function body(...args) {
  const r = await call(...args);
  assert.equal(r.status, 200, JSON.stringify(r.body).slice(0, 120));
  return r.body;
}
const state = (who) => body(who, "state");
async function cart(who, product) {
  const { user } = await state(who);
  await body(who, "account", {
    version: user.version,
    address: "Test address, Sample City 400001",
    cart: [{ id: product, qty: 1 }],
  });
  return {
    requestId: crypto.randomUUID(),
    version: user.version + 1,
    total: (await body(who, "quote")).total,
  };
}
test("auth, role, price and origin checks", async () => {
  await call("unknown", "state").expect(401);
  await call(buyer, "account", { version: 0, role: "admin" }).expect(400);
  await call(buyer, "account", {
    version: 0,
    cart: [{ id: "item2", qty: 1, price: 1 }],
  }).expect(400);
  await call(buyer, "suspend", { target: other, blocked: true }).expect(403);
  await call("seller2", "inventory", { product: "item0", delta: 3 }).expect(
    403,
  );
  await call(buyer, "state")
    .set("Origin", "https://example.invalid")
    .expect(403);
});
test("shared cart, stale mobile update, duplicate order, privacy and manual payment", async () => {
  const payload = await cart(buyer, "item0");
  assert.equal((await state(buyer)).user.cart[0].id, "item0");
  await call(buyer, "account", { version: 0, name: "New" }).expect(409);
  await call(buyer, "orders", { ...payload, total: 5 }).expect(409);
  const { id: order } = await body(buyer, "orders", payload);
  assert.equal((await body(buyer, "orders", payload)).id, order);
  assert.equal((await read("products", "item0")).stock, 9);
  assert.equal((await state(other)).orders.length, 0);
  assert.equal((await state("artist")).sales.length, 0);
  const utr = "111122223333",
    decision = {
      order,
      approve: true,
      amount: payload.total,
      bankRef: utr,
      reason: "Synthetic test credit",
    };
  await call(other, "claim", { order, utr }).expect(403);
  await body(buyer, "claim", { order, utr });
  await call(buyer, "decision", decision).expect(403);
  await call("admin", "decision", { ...decision, amount: 100 }).expect(409);
  await body("finance", "decision", decision);
  await call("admin", "decision", decision).expect(409);
  assert.equal((await state("artist")).sales.length, 1);
  assert.equal((await state("seller2")).sales.length, 0);
  const second = await body(other, "orders", await cart(other, "item1"));
  await call(other, "claim", { order: second.id, utr }).expect(409);
  await body(other, "cancel", { order: second.id });
  assert.equal((await read("products", "item1")).stock, 10);
  await call("seller2", "ship", { order, stage: "preparing" }).expect(403);
  for (const stage of ["preparing", "shipped", "delivered"])
    await body("artist", "ship", { order, stage, tracking: "TEST" });
  await body(buyer, "review", {
    order,
    product: "item0",
    stars: 5,
    text: "Test",
  });
});
test("two simultaneous checkouts for one item", async () => {
  await ref("products", "item6").update({ stock: 1 });
  const a = await cart(buyer, "item6"),
    b = await cart(other, "item6");
  const results = await Promise.all([
    call(buyer, "orders", a),
    call(other, "orders", b),
  ]);
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409]);
  assert.equal((await read("products", "item6")).stock, 0);
});
test("chat attachments and reported conversations", async () => {
  const { id: chat } = await body(buyer, "conversation", { artist: "artist" });
  const upload = () =>
    request(app)
      .post("/api/v1/upload/chat?chat=" + chat)
      .set("Authorization", "Bearer " + buyer)
      .type("image/webp");
  await upload().send(Buffer.from("invalid")).expect(415);
  await upload()
    .type("application/pdf")
    .send(Buffer.from("sample"))
    .expect(415);
  await upload()
    .send(Buffer.alloc(5 * 1024 * 1024 + 1))
    .expect(413);
  const { readFileSync } = await import("node:fs");
  await upload()
    .type("image/png")
    .send(readFileSync("web/public/0.webp"))
    .expect(415);
  const result = await upload()
    .send(readFileSync("web/public/0.webp"))
    .expect(200);
  await request(app)
    .get("/api/v1/files/" + result.body.id)
    .set("Authorization", "Bearer " + other)
    .expect(403);
  await request(app)
    .get("/api/v1/files/" + result.body.id)
    .set("Authorization", "Bearer artist")
    .expect(200);
  await body(buyer, "message", {
    chat,
    text: "Hello",
    file: result.body.id,
    requestId: crypto.randomUUID(),
  });
  await call(other, "thread", { chat }).expect(403);
  await call("admin", "thread", { chat }).expect(403);
  await body(buyer, "chatAction", { chat, action: "report" });
  assert.equal((await body("admin", "thread", { chat })).messages.length, 1);
  await body("artist", "chatAction", { chat, action: "block" });
  await call(buyer, "message", {
    chat,
    text: "test",
    requestId: crypto.randomUUID(),
  }).expect(403);
});
test("suspension takes effect", async () => {
  await body("admin", "suspend", { target: other, blocked: true });
  await call(other, "state").expect(403);
  await body("admin", "suspend", { target: other, blocked: false });
});
test("customer to artist alert and unauthorised listener", async () => {
  const { id } = await body(other, "conversation", { artist: "seller2" });
  const before = await read("chats", id);
  const watch = (who) =>
    request(app)
      .get("/api/v1/watch/" + id + "?after=" + before.time)
      .set("Authorization", "Bearer " + who);
  await watch(buyer).expect(403);
  const waiting = watch("seller2")
    .expect(200)
    .then((r) => r.body);
  await body(other, "message", {
    chat: id,
    text: "Hello there",
    requestId: crypto.randomUUID(),
  });
  assert((await waiting).time > before.time);
});
test("artist application, approval, listing moderation and scoped public image", async () => {
  const { readFileSync } = await import("node:fs");
  const upload = async (kind) =>
    (
      await request(app)
        .post("/api/v1/upload/" + kind)
        .set("Authorization", "Bearer " + other)
        .type("image/webp")
        .send(readFileSync("web/public/1.webp"))
        .expect(200)
    ).body.id;
  const proof = await upload("proof");
  await body(other, "apply", { name: "Test maker", bio: "Art", proof });
  await body("admin", "moderate", {
    kind: "artists",
    target: other,
    approve: true,
    reason: "Test",
  });
  const image = await upload("product");
  const { id } = await body(other, "product", {
    name: "Test painting",
    category: "Painting",
    price: 10000,
    description: "A handmade painting",
    stock: 2,
    style: "Minimal",
    image,
  });
  const url = "/api/v1/media/" + id + "/";
  await request(app)
    .get(url + image)
    .expect(403);
  await body("admin", "moderate", {
    kind: "products",
    target: id,
    approve: true,
    reason: "Test",
  });
  await request(app)
    .get(url + image)
    .expect(200);
  await request(app)
    .get(url + proof)
    .expect(403);
});
test("staff conflict and reviewer privacy", async () => {
  const { id: order } = await body(buyer, "orders", await cart(buyer, "item2"));
  const utr = "123412341234";
  await body(buyer, "claim", { order, utr });
  const decision = {
    order,
    approve: false,
    reason: "Internal review",
    amount: 0,
    bankRef: utr,
  };
  await ref("users", buyer).update({ role: "admin" });
  try {
    await call(buyer, "decision", decision).expect(403);
  } finally {
    await ref("users", buyer).update({ role: "customer" });
  }
  await body("admin", "decision", decision);
  const result = (await state(buyer)).orders.find((o) => o.id === order);
  assert.equal(result.status, "rejected");
  assert.equal(result.reason, undefined);
  assert.equal(result.utr, undefined);
  await body(buyer, "cancel", { order });
});

test("payment queues page beyond 150 orders and restrict finance fields", async () => {
  await call(buyer, "payments").expect(403);
  await call("artist", "payments").expect(403);
  await call("admin", "payments", { status: "unknown" }).expect(400);
  const batch = db.batch();
  for (let i = 0; i < 155; i++)
    batch.create(ref("orders", "fixture" + i), {
      time: 123,
      status: "review",
      total: 12300,
      utr: "123456789123",
      address: "Private",
      buyer: "sample",
    });
  await batch.commit();
  for (const status of ["review", undefined]) {
    let after;
    const seen = new Set();
    do {
      const result = await body("finance", "payments", { status, after });
      assert(result.orders.length <= 50);
      for (const o of result.orders) {
        if (status) assert.equal(o.status, status);
        assert.equal(o.address, undefined);
        assert.equal(o.buyer, undefined);
        assert(!seen.has(o.id));
        seen.add(o.id);
      }
      after = result.next;
    } while (after);
    assert.equal(
      [...seen].filter((id) => id.startsWith("fixture")).length,
      155,
    );
  }
});

test("catalog only returns public fields", async () => {
  await ref("products", "item0").update({ internal: "Private" });
  await ref("reviews", "sample").create({
    product: "item0",
    stars: 4,
    text: "Nice",
    time: 1,
    buyer: "Private",
  });
  const { body } = await request(app).get("/api/v1/catalog").expect(200);
  assert.equal(body.products.find((p) => p.id === "item0").internal, undefined);
  assert.equal(body.reviews.find((r) => r.id === "sample").buyer, undefined);
  assert.equal(body.artists.find((a) => a.id === other).proof, undefined);
});

test("profile validates contact changes and keeps them private", async () => {
  const { user } = await state(buyer);
  const version = user.version;
  await call(buyer, "account", { version, email: "invalid" }).expect(400);
  await call(buyer, "account", { version, phone: "123" }).expect(400);
  await body(buyer, "account", {
    version,
    name: "Profile Test",
    phone: "+919000000078",
    email: "sample@example.test",
    address: "",
  });
  const updated = (await state(buyer)).user;
  assert.equal(updated.email, "sample@example.test");
  assert.equal(updated.phone, "+919000000078");
  assert.equal(updated.address, "");
  const summary = (await state("admin")).people.find((x) => x.id === buyer);
  assert.equal(summary.phone, undefined);
  assert.equal(summary.email, undefined);
});
