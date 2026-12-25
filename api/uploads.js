import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { env, local, ref, check, admin, id, read, row } from "./store.js";
import { z } from "zod";
const s3 = local ? null : new S3Client({ region: env.AWS_REGION });
const location = (key) => ({
  Bucket: env.BUCKET,
  Key: "media/" + key + ".webp",
});
const path = (key) => resolve("data", key + ".webp");
export async function fileAccess(tx, key, u, purpose, chat = "") {
  const f = row(await tx.get(ref("files", key)));
  check(f?.owner === u.id && f.purpose === purpose && f.chat === chat);
}
export async function upload(req, res) {
  const purpose = z
    .enum(["product", "chat", "proof"])
    .parse(req.params.purpose);
  const owner = req.user.id,
    chat = purpose === "chat" ? id.parse(req.query.chat) : "";
  if (chat) {
    const c = await read("chats", chat);
    check(c?.members.includes(owner) && !c.blocked.length);
  }
  if (purpose === "product") check(req.user.role === "artist");
  check(Buffer.isBuffer(req.body), "JPEG, PNG or WebP required", 415);
  let data;
  try {
    const image = sharp(req.body, {
      limitInputPixels: 16000000,
      failOn: "warning",
    });
    const meta = await image.metadata();
    if (
      !["jpeg", "png", "webp"].includes(meta.format) ||
      !req.is("image/" + meta.format) ||
      meta.pages > 1
    )
      throw Error();
    data = await image
      .rotate()
      .resize({
        width: 1600,
        height: 1600,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp()
      .toBuffer();
  } catch {
    check(false, "Unsupported image", 415);
  }
  const doc = ref("files");
  if (local) {
    await mkdir("data", { recursive: true });
    await writeFile(path(doc.id), data);
  } else
    await s3.send(
      new PutObjectCommand({
        ...location(doc.id),
        Body: data,
        ContentType: "image/webp",
        ServerSideEncryption: "AES256",
      }),
    );
  await doc.create({ owner, purpose, chat, time: Date.now() });
  res.json({ id: doc.id });
}
export async function serve(req, res) {
  const key = id.parse(req.params.key),
    f = await read("files", key);
  if (!req.user) {
    const p = await read("products", id.parse(req.params.product));
    check(
      f?.purpose === "product" && p?.status === "approved" && p.image === key,
    );
    res.set("Cache-Control", "public, max-age=120");
  } else {
    const u = req.user;
    check(
      f &&
        (f.owner === u.id ||
          (f.purpose === "proof" && admin(u)) ||
          (f.purpose === "product" && admin(u)) ||
          (f.chat && (await read("chats", f.chat))?.members.includes(u.id))),
    );
  }
  if (local) return res.sendFile(path(key));
  if (req.user)
    return res.json({
      url: await getSignedUrl(s3, new GetObjectCommand(location(key)), {
        expiresIn: 60,
      }),
    });
  const data = await s3.send(new GetObjectCommand(location(key)));
  res.type("webp");
  data.Body.pipe(res);
}
