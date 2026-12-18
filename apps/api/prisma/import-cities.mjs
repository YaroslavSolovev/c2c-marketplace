import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { readFile } from "node:fs/promises";

// Справочник сверен с https://github.com/hflabs/city и дополнен по
// https://ru.wikipedia.org/wiki/Список_городов_России (CC BY-SA 4.0).
const rows = JSON.parse(await readFile(new URL("./cities.json", import.meta.url), "utf8"));
const db = new PrismaClient();
const key = (name, region) => [name, region].join("|").toLowerCase().replaceAll("ё", "е");

try {
  await db.$transaction(async tx => {
    const existing = await tx.city.findMany();
    const known = new Set(existing.map(city => key(city.name, city.region)));
    const data = rows.filter(([name, region]) => !known.has(key(name, region)))
      .map(([name, region]) => ({ name, region }));
    const result = await tx.city.createMany({ data });
    console.log("Добавлено городов:", result.count);
  }, { isolationLevel: "Serializable" });
} finally {
  await db.$disconnect();
}
