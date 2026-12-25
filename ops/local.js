import { spawn, execFileSync } from "node:child_process";
import { readFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { setTimeout as pause } from "node:timers/promises";
const jar = "data/firestore.jar";
mkdirSync("data", { recursive: true });
if (!existsSync(jar))
  execFileSync(
    "curl",
    [
      "-fsSL",
      "https://storage.googleapis.com/firebase-preview-drop/emulator/cloud-firestore-emulator-v1.19.8.jar",
      "-o",
      jar,
    ],
    { stdio: "inherit" },
  );
if (
  createHash("sha256").update(readFileSync(jar)).digest("hex") !==
  "9d43599ed6151199e8d604dc87fac51218e49e5f3a48519b1ae560bbe5e3382d"
)
  throw Error("Emulator checksum mismatch");
if (await fetch("http://127.0.0.1:8080").catch(() => false))
  throw Error("Port 8080 busy");
const java = spawn(
  "java",
  [
    "-jar",
    jar,
    "--host",
    "127.0.0.1",
    "--port",
    "8080",
    "--project_id",
    "demo-muse",
    "--rules",
    "firestore.rules",
  ],
  { stdio: ["ignore", "ignore", "inherit"] },
);
process.env.APP_ENV = "local";
const children = [java];
function run(...args) {
  const child = spawn(process.execPath, args, { stdio: "inherit" });
  children.push(child);
  return new Promise((resolve, reject) =>
    child.on("exit", (code) =>
      code === 0 || child.killed
        ? resolve()
        : reject(Error(args[0] + " failed")),
    ),
  );
}
function stop() {
  children.forEach((c) => c.kill());
}
process.on("SIGINT", stop);
async function wait(port, path = "") {
  for (let i = 0; i < 100; i++) {
    if (await fetch("http://127.0.0.1:" + port + path).catch(() => false))
      return;
    await pause(250);
  }
  throw Error("Service did not start on " + port);
}
try {
  await wait(8080);
  if (process.argv.includes("test")) {
    await run(
      "--test",
      "tests/api.test.js",
      "tests/rules.mjs",
      "tests/recovery.test.js",
    );
    if (process.argv.includes("browser")) {
      const reset = await fetch(
        "http://127.0.0.1:8080/emulator/v1/projects/demo-muse/databases/(default)/documents",
        { method: "DELETE" },
      );
      if (!reset.ok) throw Error("Could not reset local test data");
      run("api/main.js");
      await wait(4100, "/api/v1/catalog");
      await run("tests/browser.mjs");
      await run("tests/loading.mjs");
    }
  } else await run("api/main.js");
} finally {
  stop();
}
