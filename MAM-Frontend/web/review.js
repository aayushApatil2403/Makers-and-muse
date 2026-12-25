import sample from "./review-data.json";

export async function readSample(path, body = {}) {
  const state = sample.states[sessionStorage.getItem("persona")];
  if (path === "catalog") return sample.catalog;
  if (!state) throw Error("Sign in to review this page.");
  if (path === "state") return state;
  if (path === "thread") return sample.threads[body.chat] || { messages: [] };
  if (path === "payments")
    return {
      orders: state.orders.filter(
        (o) => !body.status || o.status === body.status,
      ),
      next: null,
    };
  if (path === "payment") return { demo: true };
  if (path.startsWith("files/"))
    return {
      url: path.endsWith(
        sample.states.admin.applications.find((a) => a.status === "pending")
          ?.proof,
      )
        ? "/5.webp"
        : "/6.webp",
    };
  if (path === "quote") {
    const subtotal = state.user.cart.reduce(
      (sum, line) =>
        sum +
        line.qty * sample.catalog.products.find((p) => p.id === line.id).price,
      0,
    );
    const discount = body.coupon === "MUSE10" ? Math.floor(subtotal / 10) : 0;
    const giftFee =
      { Classic: 19900, Premium: 29900, Luxury: 49900 }[body.gift] || 0;
    return {
      subtotal,
      discount,
      giftFee,
      shipping: 0,
      total: subtotal - discount + giftFee,
    };
  }
  throw Error(
    "This design preview uses read-only sample records.",
  );
}
