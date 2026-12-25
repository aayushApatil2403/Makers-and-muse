import test from "node:test";
import {
  initializeTestEnvironment,
  assertFails,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc } from "firebase/firestore";
test("Firestore denies direct access even with a staff claim", async () => {
  const env = await initializeTestEnvironment({
    projectId: "demo-muse",
    firestore: { host: "127.0.0.1", port: 8080 },
  });
  try {
    for (const ctx of [
      env.unauthenticatedContext(),
      env.authenticatedContext("customer"),
      env.authenticatedContext("admin", { admin: true }),
    ]) {
      const db = ctx.firestore();
      for (const name of [
        "users",
        "products",
        "orders",
        "credits",
        "files",
        "events",
        "chats",
      ]) {
        const d = doc(db, name, "test");
        await assertFails(getDoc(d));
        await assertFails(setDoc(d, { value: true }));
      }
    }
  } finally {
    await env.cleanup();
  }
});
