import { randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";

export async function photoFields(photo?: string | null) {
  // A missing field keeps the existing photo. Explicit null removes it.
  if (photo === undefined) return {};
  if (photo === null) return { photo: null, photoId: null };

  const input = Buffer.from(photo, "base64");
  try {
    if (input.length > 5 * 1024 * 1024) throw new Error();
    const image = sharp(input, { limitInputPixels: 40000000 });
    const { format, pages } = await image.metadata();
    if (!["jpeg", "png", "webp"].includes(format) || (pages && pages > 1)) {
      throw new Error();
    }
    const bytes = await image.rotate()
      .resize(1400, 1400, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();
    return { photo: new Uint8Array(bytes), photoId: randomUUID() };
  } catch {
    throw new z.ZodError([{
      code: "custom", path: ["photo"],
      message: "Выберите корректное фото JPEG, PNG или WebP до 5 МБ и 40 Мп.",
    }]);
  }
}
