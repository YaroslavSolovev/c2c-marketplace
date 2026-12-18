import "dotenv/config";
import { randomBytes } from "node:crypto";
import { z } from "zod";
import { db } from "./db.js";
import { hashPassword } from "./password.js";

const email = z.email().parse(process.argv[2]?.trim().toLowerCase());
const password = randomBytes(18).toString("base64url");

try {
  const passwordHash = await hashPassword(password);
  await db.user.create({ data: { email, name: "Администратор", role: "ADMIN", passwordHash } });
  console.log("Бэкофис — http://localhost:3000/login");
  console.log("Почта —", email);
  console.log("Пароль —", password);
} finally {
  await db.$disconnect();
}
