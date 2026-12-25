import { getMessaging } from "firebase-admin/messaging";
import { ref, local, hash, read, check, id, list, db, env } from "./store.js";
import { z } from "zod";

// Notify the client of a change without streaming private message content.
export async function watch(req, res) {
  const chat = id.parse(req.params.chat),
    user = req.user.id;
  const latest = await read("chats", chat);
  check(latest?.members.includes(user));
  const after = Number(req.query.after);
  check(Number.isSafeInteger(after), "Invalid cursor", 400);
  const stop = ref("chats", chat).onSnapshot(
    (snapshot) => {
      const data = snapshot.data();
      if (!data?.members.includes(user)) return res.sendStatus(403);
      if (data.time !== after) res.json({ time: data.time });
    },
    () => res.sendStatus(503),
  );
  const timer = setTimeout(() => res.json({ time: after }), 24000);
  res.once("close", () => {
    stop();
    clearTimeout(timer);
  });
}

export async function register(req, res) {
  check(!local && env.VAPID_PUBLIC_KEY);
  const body = z
    .strictObject({ token: z.string().min(20).max(4096), enabled: z.boolean() })
    .parse(req.body);
  const doc = ref("devices", hash(body.token));
  await db.runTransaction(async (tx) => {
    const previous = (await tx.get(doc)).data();
    if (body.enabled)
      tx.set(doc, { token: body.token, owner: req.user.id, time: Date.now() });
    else if (previous?.owner === req.user.id) tx.delete(doc);
  });
  res.json({});
}
export function pushWorker() {
  if (local || !env.VAPID_PUBLIC_KEY) return;
  const started = Date.now();
  db.collection("notices")
    .where("time", ">", started)
    .onSnapshot(
      (s) => {
        for (const event of s.docChanges()) {
          if (event.type !== "added") continue;
          deliver(event.doc.data().owner).catch(() =>
            console.error("Push delivery unavailable"),
          );
        }
      },
      () => console.error("Push listener unavailable"),
    );
}
async function deliver(uid) {
  if ((await read("users", uid))?.blocked) return;
  for (const device of await list("devices", "owner", uid)) {
    try {
      await getMessaging().send({
        token: device.token,
        notification: {
          title: "Makers & Muse",
          body: "Open your account to see a new update.",
        },
        webpush: { fcmOptions: { link: env.ORIGIN + "/account" } },
      });
    } catch (error) {
      if (error.code === "messaging/registration-token-not-registered")
        await ref("devices", device.id).delete();
      else throw error;
    }
  }
}
