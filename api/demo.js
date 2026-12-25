import { copyFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { hash, local, newUser, ref } from "./store.js";

// Called only on a fresh local startup. Keep the API test baseline separate.
export async function populateDemo(batch, goods) {
  if (!local) throw Error("Demo records require local mode");
  const now = Date.now(),
    day = 86400000;
  const create = (collection, id, fields) =>
    batch.create(ref(collection, id), fields);
  const address = "Demo House 12, Sample Lane, Pune 411001";
  const customers = {
    customer: {
      address,
      cart: [{ id: "item7", qty: 1 }],
      wish: ["item1", "item2", "item5"],
      following: ["artist"],
      boards: [{ name: "Reading corner", items: ["item1", "item2"] }],
    },
    buyer2: { address: "Test Flat 8, Example Road, Mumbai 400001" },
  };
  create("users", "applicant", newUser("Mira Rao"));
  async function file(owner, purpose, index) {
    const key = randomUUID();
    await copyFile("web/public/" + index + ".webp", "data/" + key + ".webp");
    create("files", key, { owner, purpose, chat: "", time: now });
    return key;
  }
  create("artists", "applicant", {
    name: "Mira Rao",
    bio: "I weave small cotton hangings using natural dyes.",
    status: "pending",
    time: now,
    proof: await file("applicant", "proof", 5),
  });
  create("products", "demoPrint", {
    owner: "artist",
    name: "Dusk by the Sea",
    description: "A small coastal print on textured paper.",
    category: "Paintings",
    style: "Coastal",
    stock: 4,
    price: 159900,
    image: await file("artist", "product", 6),
    status: "pending",
    time: now,
  });
  create("coupons", "MUSE10", {
    code: "MUSE10",
    active: true,
    expires: now + 30 * day,
    percent: 10,
  });
  const sold = new Map();
  const cases = [
    ["MM1001", "customer", 0, "paid", "delivered", 6],
    ["MM1002", "buyer2", 3, "paid", "delivered", 5],
    ["MM1003", "customer", 1, "paid", "shipped", 3],
    ["MM1004", "buyer2", 7, "paid", "preparing", 2],
    ["MM1005", "customer", 2, "paid", "confirmed", 1],
    ["MM1006", "buyer2", 4, "awaiting", "confirmed", 0.6],
    ["MM1007", "customer", 7, "review", "confirmed", 0.3],
    ["MM1008", "buyer2", 1, "rejected", "confirmed", 0.2],
  ];
  for (const [id, buyer, index, status, stage, age] of cases) {
    const product = "item" + index,
      [name, , rupees] = goods[index],
      owner = [3, 4, 5].includes(index) ? "seller2" : "artist";
    const total = rupees * 100,
      time = Math.floor(now - age * day),
      utr = "88000000" + id.slice(2);
    const fulfilment = { stage };
    if (["shipped", "delivered"].includes(stage))
      fulfilment.tracking = "DEMO-" + id;
    sold.set(product, (sold.get(product) || 0) + 1);
    if (status !== "paid")
      customers[buyer].holds = (customers[buyer].holds || 0) + 1;
    create("orders", id, {
      buyer,
      address: customers[buyer].address,
      lines: [{ id: product, qty: 1, name, price: total, owner }],
      sellers: [owner],
      fulfilment: { [owner]: fulfilment },
      time,
      status,
      subtotal: total,
      total,
      commission: 1500,
      gift: "None",
      giftFee: 0,
      shipping: 0,
      discount: 0,
      note: "",
      coupon: "",
      requestHash: hash(id),
      ...(status === "awaiting" ? {} : { utr }),
      ...(["paid", "rejected"].includes(status)
        ? { reviewed: time + 60000 }
        : {}),
    });
    if (status === "review") create("claims", hash(utr), { order: id });
    if (status === "paid")
      create("credits", hash(utr), {
        order: id,
        amount: total,
        by: "finance",
        time: time + 60000,
      });
    const action = { review: "claim", awaiting: "reserved" }[status] || status;
    create("events", id, {
      actor: ["claim", "reserved"].includes(action) ? buyer : "finance",
      target: id,
      action,
      time: time + 60000,
    });
  }
  for (const [product, count] of sold)
    batch.update(ref("products", product), { stock: 10 - count });
  for (const [uid, changes] of Object.entries(customers))
    batch.update(ref("users", uid), changes);
  create("reviews", hash("MM1002:item3"), {
    product: "item3",
    text: "The hand-painted leaves look lovely in daylight.",
    stars: 5,
    time: now - day,
  });
  const chat = hash(JSON.stringify(["customer", "artist"])),
    request =
      "Could you paint the floral design in sage green for a housewarming?";
  create("chats", chat, {
    members: ["customer", "artist"],
    names: ["Sneha Jain", "Aditi Kulkarni"],
    time: now - 60000,
    blocked: [],
    unread: "artist",
    request,
    stage: "pending",
  });
  for (const [sender, text, minutes] of [
    ["customer", "Do you take colour requests?", 12],
    ["artist", "Yes, which colours do you have in mind?", 7],
    ["customer", request, 1],
  ]) {
    const requestId = randomUUID();
    batch.create(ref("chats", chat).collection("messages").doc(requestId), {
      requestId,
      sender,
      text,
      chat,
      custom: text === request,
      time: now - minutes * 60000,
    });
  }
  create("tickets", "demoDelivery", {
    owner: "customer",
    target: "MM1003",
    kind: "complaint",
    status: "open",
    text: "The courier tracking has not updated since yesterday. Can you check the delivery date?",
    time: now,
  });
  create("tickets", "demoRefund", {
    owner: "buyer2",
    target: "MM1002",
    kind: "refund",
    status: "open",
    text: "The tote arrived with a damaged strap. Please review the return.",
    time: now - day,
  });
  for (const [owner, text] of [
    ["customer", "Your wall art has shipped."],
    ["artist", "New custom colour request from Sneha."],
    ["admin", "Mira Rao submitted an artist application."],
    ["finance", "Payment MM1007 is ready for review."],
  ])
    create("notices", owner, { owner, text, time: now });
}
