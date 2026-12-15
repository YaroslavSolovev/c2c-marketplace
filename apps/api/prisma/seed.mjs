import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();

async function seed(tx) {
  if (await tx.listing.count() || await tx.category.count() || await tx.city.count()) {
    console.log("Примеры добавляются только в пустую базу.");
    return;
  }

  const books = await tx.category.create({ data: { name: "Книги" } });
  const tech = await tx.category.create({ data: { name: "Электроника" } });
  const home = await tx.category.create({ data: { name: "Для дома" } });
  const sport = await tx.category.create({ data: { name: "Спорт" } });
  const kazan = await tx.city.create({ data: { name: "Казань", region: "Татарстан" } });
  const perm = await tx.city.create({ data: { name: "Пермь", region: "Пермский край" } });
  const tver = await tx.city.create({ data: { name: "Тверь", region: "Тверская область" } });

  await tx.listing.createMany({ data: [
    {
      title: "Скейтборд", priceRub: 2200, cityId: tver.id, categoryId: sport.id,
      description: "Дека 8 дюймов, мягкие колёса для асфальта. Катался одно лето.",
    },
    {
      title: "Черенки монстеры", priceRub: 0, cityId: kazan.id, categoryId: home.id,
      description: "Уже дали корни, можно высаживать. Отдам у главного корпуса КФУ.",
    },
    {
      title: "Клавиатура Keychron K2", priceRub: 4500, cityId: perm.id, categoryId: tech.id,
      description: "Коричневые переключатели, белая подсветка. Кабель и коробка на месте.",
    },
    {
      title: "Лампа с прищепкой", priceRub: 600, cityId: kazan.id, categoryId: home.id,
      description: "Крепится к столу или полке. Тёплая лампочка в комплекте.",
    },
    {
      title: "Сборник задач Демидовича", priceRub: 350, cityId: tver.id, categoryId: books.id,
      description: "Пригодится на первом курсе для матанализа. Есть пометки карандашом.",
    },
    {
      title: "Городской велосипед", priceRub: 18000, cityId: perm.id, categoryId: sport.id,
      description: "Рама на рост 165–175 см. Весной поменял цепь и тормозные колодки.",
    },
  ] });
}

try {
  await db.$transaction(seed, { isolationLevel: "Serializable" });
} finally {
  await db.$disconnect();
}
