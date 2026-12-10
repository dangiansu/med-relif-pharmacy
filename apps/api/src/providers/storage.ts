import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config.js";

/** Object storage abstraction — local disk now, S3/R2 later. */
export interface StorageProvider {
  put(key: string, data: Buffer, contentType: string): Promise<void>;
  delete(key: string): Promise<void>;
  url(key: string): string;
}

const root = path.resolve(config.uploadDir);

export const storage: StorageProvider = {
  async put(key, data) {
    const file = path.join(root, key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, data);
  },
  async delete(key) {
    await unlink(path.join(root, key)).catch(() => {});
  },
  url(key) {
    return `${config.publicAssetBase}/uploads/${key}`;
  },
};

export const uploadRoot = root;
export const imageUrl = (key: string | null | undefined) => (key ? storage.url(key) : null);
