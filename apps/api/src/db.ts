import { PrismaClient } from "@prisma/client";

export const db = new PrismaClient({
  // Only the photo endpoint needs the binary data.
  omit: { listing: { photo: true } },
});
