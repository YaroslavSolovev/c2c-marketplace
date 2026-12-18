import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";

function derive(password: string, salt: string) {
  return new Promise<Buffer>((resolve, reject) => {
    const options = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
    scrypt(password, salt, 64, options, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = await derive(password, salt);
  return salt + ":" + key.toString("hex");
}

export async function verifyPassword(password: string, hash: string) {
  const [salt, key] = hash.split(":");
  const actual = await derive(password, salt);
  return timingSafeEqual(actual, Buffer.from(key, "hex"));
}
