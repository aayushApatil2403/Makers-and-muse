import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { initializeApp, deleteApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { local } from "../api/store.js";
test("isolated emulator recovery of a sample order and its audit event", async () => {
  assert(local && process.env.FIRESTORE_EMULATOR_HOST === "127.0.0.1:8080");
  const app = initializeApp({ projectId: "demo-muse" }, "rehearsal");
  const db = getFirestore(app);
  const dir = await mkdtemp(join(tmpdir(), "muse-drill-"));
  try {
    const pair = [
      { path: "orders/example", data: { status: "paid", total: 29900 } },
      { path: "events/example", data: { target: "example", action: "paid" } },
    ];
    const source = db.collection("drills").doc(),
      destination = db.collection("drills").doc();
    const batch = db.batch();
    for (const item of pair)
      batch.create(db.doc(source.path + "/" + item.path), item.data);
    await batch.commit();
    const snapshot = await Promise.all(
      pair.map(async ({ path }) => ({
        path,
        data: (await db.doc(source.path + "/" + path).get()).data(),
      })),
    );
    const backup = join(dir, "fixture.json");
    await writeFile(backup, JSON.stringify(snapshot), { mode: 0o600 });
    const restore = db.batch();
    for (const item of JSON.parse(await readFile(backup, "utf8")))
      restore.create(db.doc(destination.path + "/" + item.path), item.data);
    await restore.commit();
    for (const item of pair)
      assert.deepEqual(
        (await db.doc(destination.path + "/" + item.path).get()).data(),
        item.data,
      );
  } finally {
    await rm(dir, { recursive: true });
    await db.terminate();
    await deleteApp(app);
  }
});
