import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { tsImport } from "tsx/esm/api";
import { demoPhoto } from "./demo.mjs";

const { hashPassword } = await tsImport("../src/password.ts", import.meta.url);
const db = new PrismaClient();
const examples = JSON.parse(await readFile(new URL("./listings.json", import.meta.url), "utf8"));

async function seed(tx) {
  if (await tx.listing.count() || await tx.category.count()) {
    console.log("Примеры добавляются только в пустой каталог.");
    return;
  }
  const sellers = new Map();
  const accounts = [];
  for (const { file, category, city, seller, hoursAgo, ...fields } of examples) {
    if (!sellers.has(seller)) {
      const email = randomUUID() + "@example.test";
      const password = randomUUID();
      const user = await tx.user.create({
        data: { name: seller, email, passwordHash: await hashPassword(password) },
      });
      sellers.set(seller, user.id);
      accounts.push([city, seller, email, password].join(" | "));
    }
    const place = await tx.city.findFirstOrThrow({ where: { name: city } });
    const group = await tx.category.findFirst({ where: { name: category } })
      ?? await tx.category.create({ data: { name: category } });
    await tx.listing.create({
      data: {
        ...fields, ...await demoPhoto(file), categoryId: group.id, cityId: place.id,
        ownerId: sellers.get(seller), isDemo: true,
        createdAt: new Date(Date.now() - hoursAgo * 3600000),
      },
    });
  }
  const path = process.env.DEMO_LOGINS || ".demo-logins.txt";
  await writeFile(path, accounts.join("\n"), { flag: "wx", mode: 0o600 });
  console.log("Доступы к демоаккаунтам сохранены в", path);
}

try {
  await db.$transaction(seed, { isolationLevel: "Serializable", timeout: 60000 });
} finally {
  await db.$disconnect();
}
