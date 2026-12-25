import { webConfig, demoAccounts } from "./store.js";
import { watch, register, pushWorker } from "./updates.js";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { env, local, identify, check } from "./store.js";
import { catalog, market } from "./market.js";
import { orders } from "./orders.js";
import { serve, upload } from "./uploads.js";
export const app = express(),
  api = express.Router();
const origin = local ? "http://127.0.0.1:4100" : env.ORIGIN;
const google = [
  "https://*.googleapis.com",
  "https://*.google.com",
  "https://*.gstatic.com",
  "https://*.firebaseapp.com",
  "https://*.recaptcha.net",
];
app.set("trust proxy", "loopback");
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "same-site" },
    crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'", ...google],
        styleSrc: ["'self'", "'unsafe-inline'"],
        connectSrc: ["'self'", ...google],
        imgSrc: ["'self'", "blob:", "data:", "https://*.amazonaws.com"],
        frameSrc: google,
        frameAncestors: ["'none'"],
        upgradeInsecureRequests: local ? null : [],
      },
    },
  }),
);
app.use("/api/v1", api);
api.use(
  (req, res, next) => {
    if (local) check(["127.0.0.1", "localhost"].includes(req.hostname));
    const from = req.get("Origin");
    check(!from || from === origin);
    res.set("Cache-Control", "no-store");
    next();
  },
  cors({ origin }),
  rateLimit({ windowMs: 60000, limit: 300 }),
  express.json({ limit: "32kb" }),
);
api.get("/config", (req, res) =>
  res.json(
    local
      ? { local: true }
      : {
          firebase: webConfig(),
          siteKey: env.RECAPTCHA_SITE_KEY,
          vapid: env.VAPID_PUBLIC_KEY,
        },
  ),
);
// Local role rehearsal only. Hosted sign-in always goes through Firebase.
if (local)
  api.post(
    "/demo-login",
    rateLimit({ windowMs: 60000, limit: 30 }),
    (req, res) => {
      const { persona, password } = z
        .strictObject({ persona: z.enum(demoAccounts), password: z.string().max(128) })
        .parse(req.body);
      check(password === "MuseDemo2026", "Check the demo password and try again.", 401);
      res.json({ persona });
    },
  );
api.get("/catalog", async (req, res) => res.json(await catalog()));
api.get("/media/:product/:key", serve);
const spec = {
  openapi: "3.1.0",
  info: { title: "Makers & Muse", version: "1.0.0" },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: {
      bearer: { type: "http", scheme: "bearer" },
      appCheck: { type: "apiKey", in: "header", name: "X-Firebase-AppCheck" },
    },
  },
  paths: {},
};
api.get("/openapi.json", (req, res) => res.json(spec));
api.use(identify);
api.post("/device", register);
api.get("/watch/:chat", watch);
api.get("/files/:key", serve);
api.post(
  "/upload/:purpose",
  rateLimit({ windowMs: 60000, limit: 12 }),
  express.raw({
    type: ["image/jpeg", "image/png", "image/webp"],
    limit: "5mb",
  }),
  upload,
);
function add(name, schema, handler) {
  spec.paths["/" + name] = {
    post: {
      operationId: name,
      security: [{ bearer: [], appCheck: [] }],
      requestBody: {
        required: true,
        content: { "application/json": { schema: z.toJSONSchema(schema) } },
      },
      responses: {
        200: { description: "JSON result" },
        default: { description: "Error with message" },
      },
    },
  };
  const limit = rateLimit({
    windowMs: 60000,
    limit: ["claim", "orders", "apply"].includes(name) ? 8 : 60,
    keyGenerator: (r) => r.user.id,
  });
  api.post("/" + name, limit, async (req, res) => {
    check(req.is("application/json"), "JSON required", 415);
    res.json(await handler(req.user, schema.parse(req.body)));
  });
}
orders(add);
market(add);
api.use((req, res) => res.sendStatus(404));
app.use((err, req, res, next) => {
  const status =
    err.publicStatus ||
    (err instanceof z.ZodError
      ? 400
      : err.code === 6
        ? 409
        : err.status === 413
          ? 413
          : err.status === 400
            ? 400
            : 500);
  if (status === 500)
    console.error("Service error", err.name, Number(err.code) || 0);
  res.status(status).json({
    message: err.publicStatus
      ? err.message
      : {
          400: "Check your form fields",
          409: "Already submitted",
          413: req.originalUrl.includes("/upload/")
            ? "Maximum image size 5 MiB"
            : "Request too large",
        }[status] || "Service unavailable",
  });
});
app.use(express.static("web/dist"));
app.get("/{*rest}", (req, res) => res.sendFile(resolve("web/dist/index.html")));
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (local) await (await import("./seed.js")).seed({ demo: true });
  pushWorker();
  app.listen(4100, "127.0.0.1", () => console.log("Makers & Muse · " + origin));
}
