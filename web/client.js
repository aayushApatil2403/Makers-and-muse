const base = import.meta.env.VITE_API || "/api/v1";
export const media = (p) =>
  p.image.startsWith("/") ? p.image : base + "/media/" + p.id + "/" + p.image;
let auth, checker, appToken, fb, recaptcha, challenge, resolver;
export let local = false;
export async function init() {
  const response = await fetch(base + "/config");
  if (!response.ok) throw Error("Could not load site configuration.");
  const cfg = await response.json();
  local = !!cfg.local;
  canPush = cfg.vapid;
  if (local) return sessionStorage.getItem("persona");
  const [{ initializeApp }, ac, authSdk] = await Promise.all([
    import("firebase/app"),
    import("firebase/app-check"),
    import("firebase/auth"),
  ]);
  fb = authSdk;
  const app = initializeApp(cfg.firebase);
  checker = ac.initializeAppCheck(app, {
    provider: new ac.ReCaptchaEnterpriseProvider(cfg.siteKey),
    isTokenAutoRefreshEnabled: true,
  });
  appToken = ac.getToken;
  auth = fb.getAuth(app);
  await auth.authStateReady();
  return auth.currentUser?.phoneNumber && auth.currentUser.emailVerified;
}
export async function login(action, fields) {
  const { email, password, phone, otp } = fields;
  if (local) {
    const response = await fetch(base + "/demo-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ persona: action, password: fields.password }),
    });
    if (!response.ok)
      throw Error(
        (await response.json().catch(() => null))?.message ||
          "Could not sign in. Try again later.",
      );
    const { persona } = await response.json();
    sessionStorage.setItem("persona", persona);
    return "ready";
  }
  try {
    if (action === "reset") {
      await fb.sendPasswordResetEmail(auth, email);
      return "reset";
    }
    if (action === "google")
      await fb.signInWithPopup(auth, new fb.GoogleAuthProvider());
    if (action === "register") {
      const { user } = await fb.createUserWithEmailAndPassword(
        auth,
        email,
        password,
      );
      await fb.sendEmailVerification(user);
      return "verify";
    }
    if (action === "email")
      await fb.signInWithEmailAndPassword(auth, email, password);
    if (action === "send") {
      recaptcha?.clear();
      recaptcha = new fb.RecaptchaVerifier(auth, "captcha", {
        size: "invisible",
      });
      challenge = await fb.linkWithPhoneNumber(
        auth.currentUser,
        phone,
        recaptcha,
      );
      return "otp";
    }
    if (action === "otp") await challenge.confirm(otp);
    if (action === "mfa")
      await resolver.resolveSignIn(
        fb.TotpMultiFactorGenerator.assertionForSignIn(
          resolver.hints.find((h) => h.factorId === "totp").uid,
          otp,
        ),
      );
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    if (!auth.currentUser.emailVerified) return "verify";
    return auth.currentUser.phoneNumber ? "ready" : "phone";
  } catch (e) {
    if (e.code === "auth/multi-factor-auth-required") {
      resolver = fb.getMultiFactorResolver(auth, e);
      return "mfa";
    }
    throw Error(
      "Sign-in could not finish. Check the details or use the original sign-in method. " +
        (e.code || ""),
    );
  }
}
export async function logout() {
  if (local) sessionStorage.removeItem("persona");
  else await auth.signOut();
  location.replace("/");
}
export async function api(path, body = {}, method = "POST") {
  const headers = {};
  if (path !== "catalog") {
    if (local)
      headers.Authorization = "Bearer " + sessionStorage.getItem("persona");
    else {
      headers.Authorization = "Bearer " + (await auth.currentUser.getIdToken());
      headers["X-Firebase-AppCheck"] = (await appToken(checker)).token;
    }
  }
  const file = body instanceof File;
  if (method === "POST")
    headers["Content-Type"] = file ? body.type : "application/json";
  const res = await fetch(base + "/" + path, {
    method,
    headers,
    body: method === "GET" ? undefined : file ? body : JSON.stringify(body),
  });
  if (!res.ok)
    throw Error(
      (await res.json().catch(() => null))?.message ||
        (res.status === 429
          ? "Slow down and try again later."
          : "Request failed"),
    );
  if (res.headers.get("content-type")?.includes("image"))
    return URL.createObjectURL(await res.blob());
  return res.json();
}
export function imageIssue(file) {
  if (!file) return "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    return "Choose a JPEG, PNG or WebP image.";
  if (!file.size || file.size > 5 * 1024 * 1024)
    return "Choose a nonempty image up to 5 MiB.";
  return "";
}
export async function upload(purpose, file) {
  const issue = imageIssue(file);
  if (issue) throw Error(issue);
  return (await api("upload/" + purpose, file)).id;
}
export const money = (n) =>
  "₹" + (n / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 });
export const fields = (e) => Object.fromEntries(new FormData(e.currentTarget));
export function go(path) {
  history.pushState({}, "", "/" + path);
  window.dispatchEvent(new Event("popstate"));
  window.scrollTo(0, 0);
}
export const date = (t) =>
  new Date(t).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
export const title = (s) =>
  s.slice(0, 1).toUpperCase() + s.slice(1).replaceAll("-", " ");

export async function watch(chat, after, signal) {
  const headers = {
    Authorization:
      "Bearer " +
      (local
        ? sessionStorage.getItem("persona")
        : await auth.currentUser.getIdToken()),
  };
  if (!local) headers["X-Firebase-AppCheck"] = (await appToken(checker)).token;
  const r = await fetch(base + "/watch/" + chat + "?after=" + after, {
    headers,
    signal,
  });
  if (!r.ok) throw Error("Reconnect to chat");
  return (await r.json()).time;
}
export let canPush = false;
export async function push(enabled) {
  const { getMessaging, getToken, deleteToken } =
    await import("firebase/messaging");
  if (enabled && (await Notification.requestPermission()) !== "granted")
    throw Error("Notification permission required");
  const serviceWorkerRegistration =
    await navigator.serviceWorker.register("/push.js");
  const messaging = getMessaging();
  const token = await getToken(messaging, {
    vapidKey: canPush,
    serviceWorkerRegistration,
  });
  await api("device", { token, enabled });
  if (!enabled) await deleteToken(messaging);
}
export async function enroll() {
  const user = auth.currentUser;
  const multi = fb.multiFactor(user);
  const secret = await fb.TotpMultiFactorGenerator.generateSecret(
    await multi.getSession(),
  );
  const code = prompt(
    "In your authenticator choose manual setup. Enter this private key on your own device, then enter the six-digit code here: " +
      secret.secretKey,
  );
  if (!code) return;
  await multi.enroll(
    fb.TotpMultiFactorGenerator.assertionForEnrollment(secret, code),
    "Authenticator",
  );
  await logout();
}

// Contact changes in hosted mode stay with the signed-in Firebase identity.
export function contactDetails(u) {
  if (local)
    return { email: u.email || u.id + "@example.test", phone: u.phone || "" };
  const user = auth.currentUser;
  if (user?.uid !== u.id) return { email: "", phone: "" };
  return { email: user.email, phone: user.phoneNumber };
}
export async function changeContact(uid, kind, value, verificationId) {
  const user = auth.currentUser;
  if (local || !user || user.uid !== uid)
    throw Error("Sign in again to change contact details.");
  try {
    if (kind === "email") {
      await fb.verifyBeforeUpdateEmail(user, value);
      return;
    }
    if (verificationId) {
      const credential = fb.PhoneAuthProvider.credential(verificationId, value);
      await fb.updatePhoneNumber(user, credential);
      await user.reload();
      await user.getIdToken(true);
      return;
    }
    const verifier = new fb.RecaptchaVerifier(auth, "profile-captcha", {
      size: "invisible",
    });
    try {
      return await new fb.PhoneAuthProvider(auth).verifyPhoneNumber(
        value,
        verifier,
      );
    } finally {
      verifier.clear();
    }
  } catch (e) {
    if (e.code === "auth/requires-recent-login")
      throw Error(
        "Sign out and sign in again before changing contact details.",
      );
    throw Error(
      "Could not verify the change. Check your details and try again.",
    );
  }
}
