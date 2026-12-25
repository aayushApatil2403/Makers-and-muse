import { z } from "zod";
import {
  env,
  local,
  ref,
  hash,
  row,
  check,
  id,
  str,
  obj,
  log,
  notify,
  staff,
  atomic,
  read,
} from "./store.js";
import QRCode from "qrcode";
const shipping = z
  .number()
  .int()
  .min(0)
  .max(1000000)
  .parse(local ? 0 : Number(env.SHIPPING_PAISE));
const commission = z
  .number()
  .int()
  .min(0)
  .max(10000)
  .parse(local ? 1500 : Number(env.COMMISSION_BPS));
const options = {
  gift: z.enum(["None", "Classic", "Premium", "Luxury"]).default("None"),
  note: z.string().trim().max(250).default(""),
  coupon: z
    .string()
    .trim()
    .max(24)
    .regex(/^[A-Z0-9]*$/)
    .default(""),
};
const paymentRef = z.string().regex(/^\d{12}$/);

async function calculate(tx, u, input) {
  check(u.cart.length > 0, "Cart is empty", 409);
  const docs = await tx.getAll(
    ...u.cart.map((line) => ref("products", line.id)),
  );
  const lines = u.cart.map(({ qty }, i) => {
    const p = row(docs[i]);
    check(
      p?.status === "approved" && p.stock >= qty,
      "Stock changed. Please update your cart.",
      409,
    );
    return { id: p.id, qty, name: p.name, owner: p.owner, price: p.price };
  });
  const sellers = [...new Set(lines.map((l) => l.owner))];
  check(!sellers.includes(u.id), "You cannot buy your own listings", 409);
  const owners = await tx.getAll(...sellers.map((s) => ref("users", s)));
  check(
    owners.every((d) => d.data()?.role === "artist" && !d.data().blocked),
    "Artist unavailable",
    409,
  );
  const giftFee = { None: 0, Classic: 19900, Premium: 29900, Luxury: 49900 }[
    input.gift
  ];
  if (giftFee)
    check(
      sellers.length === 1 && lines.reduce((n, l) => n + l.qty, 0) <= 6,
      "Choose up to six pieces by one artist for a box",
      409,
    );
  const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0);
  const promo = input.coupon && row(await tx.get(ref("coupons", input.coupon)));
  if (input.coupon)
    check(
      promo?.active && promo.expires > Date.now(),
      "Invalid or expired coupon",
      409,
    );
  const discount = promo ? Math.floor((subtotal * promo.percent) / 100) : 0;
  const total = subtotal + shipping + giftFee - discount;
  check(
    total > 0 && total <= 10000000,
    "Order amount outside supported range",
    409,
  );
  return {
    lines,
    sellers,
    subtotal,
    shipping,
    discount,
    giftFee,
    total,
    commission,
    ...Object.fromEntries(Object.keys(options).map((k) => [k, input[k]])),
  };
}
export function orders(add) {
  add("quote", obj(options), (u, b) =>
    atomic(u, (tx, fresh) => calculate(tx, fresh, b)),
  );
  add(
    "orders",
    obj({ ...options, requestId: z.uuid(), version: z.int(), total: z.int() }),
    async (u, b) => {
      const oid = hash(u.id + ":" + b.requestId);
      return atomic(u, async (tx, fresh) => {
        const doc = ref("orders", oid),
          prev = row(await tx.get(doc));
        if (prev) {
          check(
            prev.requestHash === hash(JSON.stringify(b)),
            "Retry data changed",
            409,
          );
          return { id: oid };
        }
        check(
          fresh.version === b.version && fresh.address.length >= 10,
          "Save your address and refresh the cart",
          409,
        );
        check(!staff(u), "Use a separate customer account");
        check((fresh.holds || 0) < 3, "Complete or cancel an open order", 409);
        const quote = await calculate(tx, fresh, b);
        check(quote.total === b.total, "Price changed. Review again.", 409);
        for (const l of quote.lines) {
          const p = row(await tx.get(ref("products", l.id)));
          l.remaining = p.stock - l.qty;
        }
        for (const l of quote.lines) {
          tx.update(ref("products", l.id), { stock: l.remaining });
          delete l.remaining;
        }
        tx.create(doc, {
          ...quote,
          buyer: u.id,
          address: fresh.address,
          requestHash: hash(JSON.stringify(b)),
          status: "awaiting",
          time: Date.now(),
          fulfilment: Object.fromEntries(
            quote.sellers.map((s) => [s, { stage: "confirmed" }]),
          ),
        });
        tx.update(ref("users", u.id), {
          version: fresh.version + 1,
          cart: [],
          holds: (fresh.holds || 0) + 1,
        });
        log(tx, u, "reserved", oid);
        return { id: oid };
      });
    },
  );
  add("payment", obj({ order: id }), async (u, b) => {
    const o = await read("orders", b.order);
    check(o?.buyer === u.id && ["awaiting", "rejected"].includes(o.status));
    if (local || env.APP_ENV === "staging") return { demo: true };
    const url =
      "upi://pay?" +
      new URLSearchParams({
        pa: env.UPI,
        pn: env.MERCHANT,
        am: (o.total / 100).toFixed(2),
        cu: "INR",
        tn: o.id.slice(0, 16),
      })
        .toString()
        .replaceAll("+", "%20");
    return { qr: await QRCode.toDataURL(url), payee: env.UPI };
  });
  add("claim", obj({ order: id, utr: paymentRef }), (u, b) =>
    atomic(u, async (tx) => {
      const doc = ref("orders", b.order),
        o = row(await tx.get(doc));
      check(o?.buyer === u.id);
      if (o.status === "review" && o.utr === b.utr) return {};
      check(
        ["awaiting", "rejected"].includes(o.status),
        "Payment under review or closed",
        409,
      );
      const k = hash(b.utr);
      check(
        !(await tx.get(ref("credits", k))).exists &&
          !(await tx.get(ref("claims", k))).exists,
        "Reference already in use. Contact support.",
        409,
      );
      tx.create(ref("claims", k), { order: o.id });
      tx.update(doc, { status: "review", utr: b.utr });
      log(tx, u, "claim", o.id, { reference: k });
      return {};
    }),
  );
  add(
    "decision",
    obj({
      order: id,
      approve: z.boolean(),
      reason: str(200),
      amount: z.int(),
      bankRef: paymentRef,
    }),
    (u, b) =>
      atomic(u, async (tx) => {
        check(staff(u));
        const doc = ref("orders", b.order),
          o = row(await tx.get(doc));
        check(o?.status === "review", "Already reviewed", 409);
        check(o.buyer !== u.id && !o.sellers.includes(u.id));
        const k = hash(o.utr);
        check(row(await tx.get(ref("claims", k)))?.order === o.id);
        if (b.approve) {
          check(
            o.total === b.amount && b.bankRef === o.utr,
            "Credit details do not match",
            409,
          );
          check(
            !(await tx.get(ref("credits", k))).exists,
            "Credit already applied",
            409,
          );
          await releaseHold(tx, o.buyer);
          tx.create(ref("credits", k), {
            order: o.id,
            amount: b.amount,
            by: u.id,
            time: Date.now(),
          });
          for (const seller of o.sellers)
            notify(tx, seller, "New confirmed order " + o.id.slice(0, 8));
        }
        tx.delete(ref("claims", k));
        const status = b.approve ? "paid" : "rejected";
        tx.update(doc, { status, reviewed: Date.now() });
        log(tx, u, status, o.id, {
          reference: k,
          reason: b.reason,
          amount: b.amount,
        });
        notify(tx, o.buyer, "Payment " + status + " · " + o.id.slice(0, 8));
        return {};
      }),
  );
  add("cancel", obj({ order: id }), (u, b) =>
    atomic(u, async (tx) => {
      const doc = ref("orders", b.order),
        o = row(await tx.get(doc));
      check(
        o &&
          (o.buyer === u.id || staff(u)) &&
          ["awaiting", "rejected"].includes(o.status),
      );
      const products = await tx.getAll(
        ...o.lines.map((l) => ref("products", l.id)),
      );
      await releaseHold(tx, o.buyer);
      products.forEach((p, i) =>
        tx.update(p.ref, { stock: p.data().stock + o.lines[i].qty }),
      );
      tx.update(doc, { status: "cancelled" });
      log(tx, u, "cancelled", o.id);
      return {};
    }),
  );
  add(
    "ship",
    obj({
      order: id,
      stage: z.enum(["preparing", "shipped", "delivered"]),
      tracking: z.string().trim().max(100).default(""),
    }),
    (u, b) =>
      atomic(u, async (tx) => {
        const doc = ref("orders", b.order),
          o = row(await tx.get(doc));
        check(
          o?.status === "paid" &&
            u.role === "artist" &&
            o.sellers.includes(u.id),
        );
        const previous = o.fulfilment[u.id];
        check(
          {
            confirmed: "preparing",
            preparing: "shipped",
            shipped: "delivered",
          }[previous.stage] === b.stage &&
            (b.stage !== "shipped" || b.tracking),
          "Invalid stage or tracking reference",
          409,
        );
        tx.update(doc, {
          fulfilment: {
            ...o.fulfilment,
            [u.id]: {
              stage: b.stage,
              tracking: b.tracking || previous.tracking || "",
              time: Date.now(),
            },
          },
        });
        log(tx, u, b.stage, o.id);
        notify(tx, o.buyer, "Order " + o.id.slice(0, 8) + " · " + b.stage);
        return {};
      }),
  );
  add(
    "review",
    obj({
      order: id,
      product: id,
      stars: z.int().min(1).max(5),
      text: str(500),
    }),
    (u, b) =>
      atomic(u, async (tx) => {
        const o = row(await tx.get(ref("orders", b.order))),
          l = o?.lines.find((l) => l.id === b.product);
        check(
          l &&
            o.buyer === u.id &&
            o.status === "paid" &&
            o.fulfilment[l.owner].stage === "delivered",
        );
        tx.create(ref("reviews", hash(b.order + ":" + b.product)), {
          product: b.product,
          text: b.text,
          stars: b.stars,
          time: Date.now(),
        });
        return {};
      }),
  );
}
export function sellerOrder(o, u) {
  const lines = o.lines.filter((l) => l.owner === u.id);
  const subtotal = lines.reduce((v, l) => v + l.price * l.qty, 0);
  return {
    id: o.id,
    time: o.time,
    lines,
    subtotal,
    net: subtotal - Math.round((subtotal * o.commission) / 10000),
    address: o.fulfilment[u.id].stage !== "delivered" ? o.address : "",
    gift: o.gift,
    note: o.note,
    ...o.fulfilment[u.id],
  };
}

async function releaseHold(tx, uid) {
  const user = ref("users", uid);
  const data = row(await tx.get(user));
  check(!!data);
  tx.update(user, { holds: Math.max(0, (data.holds || 0) - 1) });
}
