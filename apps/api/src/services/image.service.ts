import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { badRequest } from "../lib/errors.js";
import { storage } from "../providers/storage.js";

export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"]);

/** Validates, resizes and converts to WebP before storing. Returns the storage key. */
export async function processAndStore(file: unknown, folder: string, maxSize = 1200): Promise<string> {
  if (!(file instanceof File)) throw badRequest("Please choose an image file");
  if (!ALLOWED.has(file.type)) throw badRequest("Only JPG, PNG, WebP or AVIF images are allowed");
  if (file.size > MAX_UPLOAD_BYTES) throw badRequest("Image must be 5 MB or smaller");
  let out: Buffer;
  try {
    out = await sharp(Buffer.from(await file.arrayBuffer()))
      .rotate()
      .resize(maxSize, maxSize, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
  } catch {
    throw badRequest("That file doesn't look like a valid image");
  }
  const key = `${folder}/${randomUUID()}.webp`;
  await storage.put(key, out, "image/webp");
  return key;
}

export async function removeKeys(keys: (string | null | undefined)[]) {
  await Promise.all(keys.filter(Boolean).map((k) => storage.delete(k!)));
}
