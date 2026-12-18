import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";

export async function demoPhoto(name) {
  const photo = await readFile(new URL(`./photos/${name}.webp`, import.meta.url));
  return { photo, photoId: randomUUID() };
}
