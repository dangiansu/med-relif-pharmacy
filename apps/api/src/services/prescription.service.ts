import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";
import { badRequest } from "../lib/errors.js";

export const MAX_PRESCRIPTION_FILES = 3;
export const MAX_PRESCRIPTION_BYTES = 5 * 1024 * 1024;
const TYPES = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf"]);
const MIME: Record<string, string> = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", pdf: "application/pdf" };

/** Private storage: outside the public /uploads tree, served only through an admin-authenticated route. */
const root = path.resolve(config.privateUploadDir, "prescriptions");

/** Trust the file's bytes, not the browser-supplied type. */
function sniff(buf: Buffer): string | null {
  if (buf[0] === 0xff && buf[1] === 0xd8) return "jpg";
  if (buf.subarray(0, 4).toString("hex") === "89504e47") return "png";
  if (buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP") return "webp";
  if (buf.subarray(0, 5).toString() === "%PDF-") return "pdf";
  return null;
}

export async function storePrescriptions(files: File[]): Promise<string[]> {
  if (files.length > MAX_PRESCRIPTION_FILES) throw badRequest(`You can attach up to ${MAX_PRESCRIPTION_FILES} files`);
  const ready: { buf: Buffer; ext: string }[] = [];
  for (const f of files) {
    if (!TYPES.has(f.type)) throw badRequest("Prescriptions must be JPG, PNG, WebP or PDF");
    if (f.size > MAX_PRESCRIPTION_BYTES) throw badRequest("Each file must be 5 MB or smaller");
    const buf = Buffer.from(await f.arrayBuffer());
    const ext = sniff(buf);
    if (!ext) throw badRequest("That file doesn't look like a valid image or PDF");
    ready.push({ buf, ext });
  }
  if (!ready.length) return [];
  await mkdir(root, { recursive: true });
  const keys: string[] = [];
  for (const { buf, ext } of ready) {
    const key = `${randomUUID()}.${ext}`;
    await writeFile(path.join(root, key), buf);
    keys.push(key);
  }
  return keys;
}

export async function readPrescription(key: string) {
  if (!/^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/.test(key)) return null;
  const data = await readFile(path.join(root, key)).catch(() => null);
  return data ? { data, type: MIME[key.split(".").pop()!] } : null;
}
