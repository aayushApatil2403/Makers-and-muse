import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { getAppCheck } from "firebase-admin/app-check";
import { randomUUID, createHash } from "node:crypto";
import { z } from "zod";
export const env = process.env,
  local = env.APP_ENV === "local";
if (local) {
  if (env.NODE_ENV === "production") throw Error("Local mode forbidden");
  env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8080";
} else {
  if (
    !["production", "staging"].includes(env.APP_ENV) ||
    Object.keys(env).some((k) => k.includes("EMULATOR_HOST"))
  )
    throw Error("Choose staging or production with isolated services");
  if (env.APP_ENV === "production" && env.LAUNCH_APPROVED !== "yes")
    throw Error("Production launch disabled");
  for (const k of [
    "PROJECT_ID",
    "ORIGIN",
    "BUCKET",
    "AWS_REGION",
    "UPI",
    "MERCHANT",
    "SHIPPING_PAISE",
    "COMMISSION_BPS",
    "FIREBASE_WEB",
    "RECAPTCHA_SITE_KEY",
  ])
    if (!env[k]) throw Error("Missing " + k);
  if (
    !/^https:\/\/[\w.-]+$/.test(env.ORIGIN) ||
    !/^[-\w.]+@[\w.-]+$/.test(env.UPI) ||
    env.PRICES_INCLUDE_TAX !== "yes"
  )
    throw Error("Confirm origin, UPI and tax settings");
}
initializeApp({ projectId: local ? "demo-muse" : env.PROJECT_ID });
export const db = getFirestore(),
  ref = (c, id = randomUUID()) => db.collection(c).doc(id);
export const hash = (s) => createHash("sha256").update(s).digest("hex");
export const row = (d) => (d.exists ? { ...d.data(), id: d.id } : null);
export const read = async (c, id) => row(await ref(c, id).get());
export async function list(c, key, val, op = "==", limit = 150) {
  const q = key ? db.collection(c).where(key, op, val) : db.collection(c);
  return (await q.limit(limit).get()).docs.map(row);
}
export function check(ok, msg = "Access denied", status = 403) {
  if (!ok) throw Object.assign(Error(msg), { publicStatus: status });
}
export const id = z.string().regex(/^[A-Za-z0-9_-]{1,128}$/),
  str = (max = 100) => z.string().trim().min(1).max(max);
export const obj = z.strictObject;
export const newUser = (name, role = "customer") => ({
  name,
  role,
  blocked: false,
  version: 0,
  cart: [],
  wish: [],
  boards: [],
  following: [],
  address: "",
  created: Date.now(),
});
export function log(tx, user, action, target, detail = {}) {
  tx.create(ref("events"), {
    actor: user.id,
    action,
    target,
    time: Date.now(),
    ...detail,
  });
}
export function notify(tx, owner, text) {
  tx.create(ref("notices"), { owner, text, time: Date.now() });
}
export const demoAccounts = [
  "customer",
  "artist",
  "admin",
  "buyer2",
  "seller2",
  "finance",
];
export async function identify(req, res, next) {
  const token = req.headers.authorization?.match(/^Bearer (\S+)$/)?.[1];
  let uid,
    name,
    second = false;
  if (local) {
    uid = token;
    check(demoAccounts.includes(uid), "Choose a local account", 401);
  } else {
    let claims;
    try {
      await getAppCheck().verifyToken(req.get("X-Firebase-AppCheck") || "");
      claims = await getAuth().verifyIdToken(token, true);
    } catch {
      check(false, "Sign in again", 401);
    }
    check(
      claims.email_verified &&
        claims.phone_number &&
        ["google.com", "password"].includes(claims.firebase.sign_in_provider),
      "Verify email and link your phone",
      401,
    );
    uid = id.parse(claims.uid);
    name = (claims.name || "Customer").slice(0, 80);
    second =
      !!claims.firebase.sign_in_second_factor &&
      Date.now() / 1000 - claims.auth_time < 3600;
  }
  let u = await read("users", uid);
  if (!u && !local) {
    await ref("users", uid)
      .create(newUser(name))
      .catch((e) => {
        if (e.code !== 6) throw e;
      });
    u = await read("users", uid);
  }
  check(u && !u.blocked);
  if (!local && ["finance", "admin"].includes(u.role))
    check(second, "Staff must reauthenticate with MFA", 401);
  req.user = u;
  next();
}
export const admin = (u) => u.role === "admin",
  staff = (u) => admin(u) || u.role === "finance";
export async function atomic(u, handler) {
  return db.runTransaction(async (tx) => {
    const fresh = row(await tx.get(ref("users", u.id)));
    check(fresh && !fresh.blocked && fresh.role === u.role);
    return handler(tx, fresh);
  });
}

export function webConfig() {
  const allowed = [
    "apiKey",
    "authDomain",
    "projectId",
    "storageBucket",
    "messagingSenderId",
    "appId",
  ];
  const config = JSON.parse(env.FIREBASE_WEB);
  check(
    config.projectId === env.PROJECT_ID,
    "Project configuration mismatch",
    503,
  );
  return Object.fromEntries(allowed.map((key) => [key, config[key]]));
}
