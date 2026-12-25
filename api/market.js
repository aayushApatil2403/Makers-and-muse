import { z } from "zod";
import { FieldPath } from "firebase-admin/firestore";
import {
  local,
  db,
  ref,
  hash,
  row,
  read,
  list,
  check,
  id,
  str,
  obj,
  log,
  notify,
  admin,
  staff,
  atomic,
} from "./store.js";
import { sellerOrder } from "./orders.js";
import { fileAccess } from "./uploads.js";
const recent = (a, b) => b.time - a.time;
const summary = ({ id, name, role, blocked }) => ({ id, name, role, blocked });
const publicArtist = ({ id, name, bio }) => ({ id, name, bio });
const pick = (coll, user) => list(coll, "owner", user.id);
const paymentSummary = ({ id, status, total, time, utr }) => ({
  id,
  status,
  total,
  time,
  utr,
});
export async function catalog() {
  const [products, artists, reviews] = await Promise.all([
    list("products", "status", "approved"),
    list("artists", "status", "approved"),
    list("reviews"),
  ]);
  return {
    products: products
      .sort(recent)
      .map(
        ({
          id,
          owner,
          name,
          category,
          style,
          price,
          stock,
          image,
          status,
          description,
          time,
        }) => ({
          id,
          owner,
          name,
          category,
          style,
          price,
          stock,
          image,
          status,
          description,
          time,
        }),
      ),
    artists: artists.map(publicArtist),
    reviews: reviews.map(({ id, product, text, stars, time }) => ({
      id,
      product,
      text,
      stars,
      time,
    })),
  };
}
async function state(u) {
  const artist = u.role === "artist";
  const [
    orders,
    chats,
    notices,
    tickets,
    application,
    stock,
    sales,
    people,
    applications,
    products,
    coupons,
    events,
  ] = await Promise.all([
    staff(u) ? list("orders") : list("orders", "buyer", u.id),
    list("chats", "members", u.id, "array-contains"),
    pick("notices", u),
    admin(u) ? list("tickets") : pick("tickets", u),
    read("artists", u.id),
    artist ? pick("products", u) : [],
    artist ? list("orders", "sellers", u.id, "array-contains") : [],
    admin(u) ? list("users") : [],
    admin(u) ? list("artists") : [],
    admin(u) ? list("products") : [],
    admin(u) ? list("coupons") : [],
    staff(u) ? list("events") : [],
  ]);
  return {
    user: u,
    orders: orders
      .sort(recent)
      .map((o) =>
        u.role === "finance"
          ? paymentSummary(o)
          : staff(u)
            ? o
            : customerOrder(o),
      ),
    chats: chats.sort(recent),
    notices: notices.sort(recent),
    tickets,
    application,
    stock,
    sales: sales
      .filter((o) => o.status === "paid")
      .sort(recent)
      .map((o) => sellerOrder(o, u)),
    people: people.map(summary),
    applications,
    products,
    coupons,
    events: events
      .filter(
        (e) =>
          admin(u) ||
          ["claim", "rejected", "paid", "refund recorded"].includes(e.action),
      )
      .sort(recent),
  };
}
export function market(add) {
  add("state", obj({}), state);
  add(
    "payments",
    obj({
      status: z
        .enum([
          "review",
          "awaiting",
          "rejected",
          "paid",
          "cancelled",
          "refunded",
        ])
        .optional(),
      after: id.optional(),
    }),
    async (u, { status, after }) => {
      check(staff(u));
      const orders = db.collection("orders");
      // Use the existing single-field indexes. A decision can change the
      // cursor order's status while an operator is paging through a queue.
      let query = status
        ? orders.where("status", "==", status).orderBy(FieldPath.documentId())
        : orders.orderBy("time", "desc");
      if (after) {
        if (status) query = query.startAfter(after);
        else {
          const cursor = await orders.doc(after).get();
          check(cursor.exists, "Refresh payments", 409);
          query = query.startAfter(cursor);
        }
      }
      const docs = (await query.limit(51).get()).docs;
      return {
        orders: docs
          .slice(0, 50)
          .map((d) => (admin(u) ? row(d) : paymentSummary(row(d)))),
        next: docs.length > 50 ? docs[49].id : null,
      };
    },
  );
  add(
    "account",
    obj({
      version: z.int(),
      name: str(70).optional(),
      address: z
        .union([z.literal(""), z.string().trim().min(10).max(400)])
        .optional(),
      // Hosted email and phone belong to Firebase Authentication.
      ...(local
        ? {
            email: z.email().max(254).optional(),
            phone: z
              .string()
              .regex(/^\+[1-9][0-9]{7,14}$/)
              .optional(),
          }
        : {}),
      cart: z
        .array(obj({ id, qty: z.int().min(1).max(20) }))
        .max(30)
        .optional(),
      wish: z.array(id).max(150).optional(),
      following: z.array(id).max(100).optional(),
      boards: z
        .array(obj({ name: str(40), items: z.array(id).max(100) }))
        .max(20)
        .optional(),
    }),
    (u, b) =>
      atomic(u, async (tx, fresh) => {
        check(
          b.version === fresh.version,
          "Changed on another device. Refresh and try again.",
          409,
        );
        if (b.cart)
          check(
            new Set(b.cart.map((l) => l.id)).size === b.cart.length,
            "Duplicate item",
            400,
          );
        tx.update(ref("users", u.id), { ...b, version: b.version + 1 });
        return {};
      }),
  );
  add("apply", obj({ name: str(70), bio: str(600), proof: id }), (u, b) =>
    atomic(u, async (tx) => {
      check(u.role === "customer");
      await fileAccess(tx, b.proof, u, "proof");
      tx.set(ref("artists", u.id), {
        ...b,
        status: "pending",
        time: Date.now(),
      });
      log(tx, u, "applied", u.id);
      return {};
    }),
  );
  add(
    "product",
    obj({
      product: id.optional(),
      name: str(90),
      price: z.int().min(100).max(10000000),
      stock: z.int().min(0).max(10000),
      category: str(40),
      style: str(40),
      image: id,
      description: str(900),
    }),
    (u, { product, ...b }) =>
      atomic(u, async (tx) => {
        check(u.role === "artist");
        const doc = ref("products", product);
        if (product) {
          const p = row(await tx.get(doc));
          check(p?.owner === u.id);
          check(p.stock === b.stock, "Adjust quantities using inventory", 409);
        }
        await fileAccess(tx, b.image, u, "product");
        tx.set(doc, { ...b, owner: u.id, status: "pending", time: Date.now() });
        log(tx, u, "product submitted", doc.id);
        return { id: doc.id };
      }),
  );
  add(
    "inventory",
    obj({ product: id, delta: z.int().min(-500).max(500) }),
    (u, b) =>
      atomic(u, async (tx) => {
        const doc = ref("products", b.product),
          p = row(await tx.get(doc));
        check(
          p?.owner === u.id && u.role === "artist" && p.stock + b.delta >= 0,
        );
        tx.update(doc, { stock: p.stock + b.delta });
        log(tx, u, "stock", b.product, { delta: b.delta });
        return {};
      }),
  );
  add(
    "moderate",
    obj({
      kind: z.enum(["products", "artists"]),
      target: id,
      approve: z.boolean(),
      reason: str(250),
    }),
    (u, b) =>
      atomic(u, async (tx) => {
        check(admin(u) && u.id !== b.target);
        const doc = ref(b.kind, b.target),
          item = row(await tx.get(doc));
        check(item?.status === "pending", "Already reviewed", 409);
        const status = b.approve ? "approved" : "rejected";
        if (b.kind === "artists" && b.approve) {
          const who = ref("users", b.target);
          check(row(await tx.get(who))?.role === "customer");
          tx.update(who, { role: "artist" });
        }
        tx.update(doc, { status });
        log(tx, u, status, b.target, { reason: b.reason });
        notify(tx, item.owner || item.id, status + " · " + b.reason);
        return {};
      }),
  );
  add("suspend", obj({ target: id, blocked: z.boolean() }), (u, b) =>
    atomic(u, async (tx) => {
      check(admin(u));
      const doc = ref("users", b.target),
        target = row(await tx.get(doc));
      check(target && !staff(target));
      tx.update(doc, { blocked: b.blocked });
      log(tx, u, b.blocked ? "suspend" : "restore", b.target);
      return {};
    }),
  );
  add(
    "coupon",
    obj({
      code: z.string().regex(/^[A-Z0-9]{3,24}$/),
      expires: z.int(),
      percent: z.int().min(1).max(80),
      active: z.boolean(),
    }),
    (u, b) =>
      atomic(u, async (tx) => {
        check(admin(u));
        tx.set(ref("coupons", b.code), b);
        log(tx, u, "promotion", b.code);
        return {};
      }),
  );
  add("conversation", obj({ artist: id }), (u, b) =>
    atomic(u, async (tx) => {
      const a = row(await tx.get(ref("artists", b.artist)));
      check(a?.status === "approved" && u.id !== a.id);
      const doc = ref("chats", hash(JSON.stringify([u.id, a.id])));
      if (!(await tx.get(doc)).exists)
        tx.create(doc, {
          members: [u.id, a.id],
          names: [u.name, a.name],
          time: Date.now(),
          blocked: [],
          unread: "",
        });
      return { id: doc.id };
    }),
  );
  add(
    "message",
    obj({
      chat: id,
      text: str(1500),
      file: id.optional(),
      custom: z.boolean().default(false),
      requestId: z.uuid(),
    }),
    (u, b) =>
      atomic(u, async (tx) => {
        const doc = ref("chats", b.chat),
          c = row(await tx.get(doc));
        check(c?.members.includes(u.id) && !c.blocked.length);
        const recipient = c.members.find((m) => m !== u.id);
        check(!row(await tx.get(ref("users", recipient)))?.blocked);
        const msg = doc.collection("messages").doc(b.requestId);
        if ((await tx.get(msg)).exists) return {};
        if (b.file) await fileAccess(tx, b.file, u, "chat", c.id);
        const time = Date.now();
        tx.create(msg, { ...b, sender: u.id, time });
        tx.update(doc, {
          time,
          unread: recipient,
          ...(b.custom ? { request: b.text, stage: "pending" } : {}),
        });
        notify(tx, recipient, "New message");
        return {};
      }),
  );
  add("thread", obj({ chat: id }), async (u, b) => {
    const doc = ref("chats", b.chat),
      c = row(await doc.get());
    check(c?.members.includes(u.id) || (admin(u) && c?.reported));
    if (!c.members.includes(u.id))
      await atomic(u, async (tx) =>
        log(tx, u, "review reported conversation", c.id),
      );
    else if (c.unread === u.id)
      await atomic(u, async (tx) => {
        if (row(await tx.get(doc)).unread === u.id)
          tx.update(doc, { unread: "" });
      });
    return {
      messages: (
        await doc.collection("messages").orderBy("time", "desc").limit(60).get()
      ).docs
        .map(row)
        .reverse(),
    };
  });
  add(
    "chatAction",
    obj({
      chat: id,
      action: z.enum([
        "block",
        "unblock",
        "report",
        "accepted",
        "completed",
        "declined",
      ]),
    }),
    (u, b) =>
      atomic(u, async (tx) => {
        const doc = ref("chats", b.chat),
          c = row(await tx.get(doc));
        check(c?.members.includes(u.id));
        if (b.action === "report") {
          tx.update(doc, { reported: true });
          tx.create(ref("tickets"), {
            owner: u.id,
            kind: "chat",
            target: c.id,
            status: "open",
            time: Date.now(),
          });
        } else if (["block", "unblock"].includes(b.action))
          tx.update(doc, {
            blocked:
              b.action === "block"
                ? [...new Set([...c.blocked, u.id])]
                : c.blocked.filter((x) => x !== u.id),
          });
        else {
          check(u.id === c.members[1] && c.request && !c.blocked.length);
          tx.update(doc, { stage: b.action });
          notify(tx, c.members[0], "Custom request " + b.action);
        }
        log(tx, u, b.action, c.id);
        return {};
      }),
  );
  add(
    "ticket",
    obj({
      kind: z.enum(["refund", "complaint", "deletion", "correction"]),
      target: id,
      text: str(600),
    }),
    (u, b) =>
      atomic(u, async (tx) => {
        if (b.kind === "refund") {
          const o = row(await tx.get(ref("orders", b.target)));
          check(o?.buyer === u.id && o.status === "paid");
        }
        tx.create(ref("tickets"), {
          ...b,
          owner: u.id,
          status: "open",
          time: Date.now(),
        });
        log(tx, u, b.kind, b.target);
        return {};
      }),
  );
  add(
    "resolve",
    obj({ ticket: id, result: str(300), refunded: z.boolean() }),
    (u, b) =>
      atomic(u, async (tx) => {
        check(admin(u));
        const doc = ref("tickets", b.ticket),
          t = row(await tx.get(doc));
        check(t?.status === "open");
        if (b.refunded) {
          check(t.kind === "refund" && u.id !== t.owner);
          const order = ref("orders", t.target);
          check(row(await tx.get(order))?.status === "paid");
          tx.update(order, { status: "refunded" });
        }
        if (t.kind === "chat")
          tx.update(ref("chats", t.target), { reported: false });
        tx.update(doc, { status: "closed", result: b.result });
        log(tx, u, b.refunded ? "refund recorded" : "closed", t.id, {
          result: b.result,
        });
        notify(tx, t.owner, b.result);
        return {};
      }),
  );
}

function customerOrder(order) {
  const { reason, requestHash, commission, utr, ...safe } = order;
  return safe;
}
