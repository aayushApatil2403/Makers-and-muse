import { db, local, ref, newUser, read, demoAccounts } from "./store.js";
export async function seed({ demo = false } = {}) {
  if (!local || (await read("users", "admin"))) return;
  const batch = db.batch();
  for (const [uid, name, role] of [
    ["artist", "Aditi Kulkarni", "artist"],
    ["seller2", "Rohan Mehta", "artist"],
    ["customer", "Sneha Jain", "customer"],
    ["buyer2", "Priya Sharma", "customer"],
    ["admin", "Studio admin", "admin"],
    ["finance", "Payment desk", "finance"],
  ]) {
    batch.create(ref("users", uid), {
      ...newUser(name, role),
      email: uid + "@example.test",
      phone: "+91900000000" + demoAccounts.indexOf(uid),
    });
    if (role === "artist")
      batch.create(ref("artists", uid), {
        name,
        bio:
          uid === "artist"
            ? "A little bit of nature, captured in watercolour and clay."
            : "Textiles, gifts and everyday objects made by hand.",
        status: "approved",
      });
  }
  const goods = [
    ["Floral Painting", "Paintings", 2499, "Botanical"],
    ["Mandala Wall Art", "Wall Art", 1299, "Traditional"],
    ["Sandstone Vase", "Decor", 1499, "Minimal"],
    ["Handpainted Tote", "Accessories", 799, "Botanical"],
    ["Meadow Gift Box", "Gift Boxes", 1999, "Pastel"],
    ["Cotton Dreamcatcher", "Wall Art", 1199, "Boho"],
    ["Evening Tide", "Paintings", 2499, "Coastal"],
    ["Moss Glaze Mug", "Decor", 699, "Rustic"],
  ];
  goods.forEach(([name, category, price, style], i) =>
    batch.create(ref("products", "item" + i), {
      name,
      category,
      price: price * 100,
      style,
      owner: [3, 4, 5].includes(i) ? "seller2" : "artist",
      image: "/" + i + ".webp",
      stock: 10,
      status: "approved",
      description:
        "Handmade in small batches. Each piece varies slightly in colour and finish.",
      time: Date.now() - i,
    }),
  );
  if (demo) await (await import("./demo.js")).populateDemo(batch, goods);
  await batch.commit();
}
