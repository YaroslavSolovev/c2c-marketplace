import "dotenv/config";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, expect, it, vi } from "vitest";

// Only this run owns this schema. Never clear the developer's tables.
const schema = "test_" + randomUUID().replaceAll("-", "");
const url = new URL(process.env.DATABASE_URL!);
url.searchParams.set("schema", schema);
vi.stubEnv("DATABASE_URL", url.href);
const { app } = await import("../src/app.js");
const { db } = await import("../src/db.js");
const api = request(app);
const path = "/api/listings";

beforeAll(async () => {
  execFileSync("prisma", ["migrate", "deploy"], {
    env: { ...process.env, DATABASE_URL: url.href },
  });
  await db.category.createMany({ data: [{ name: "Спорт" }, { name: "Другое" }] });
  await db.city.createMany({ data: [
    { name: "Пермь", region: "Пермский край" }, { name: "Тверь", region: "Тверская область" },
  ] });
  const base = { categoryId: 1, cityId: 1, description: "Как новый", title: "Велосипед",
    priceRub: 1000, createdAt: new Date("2025-01-01") };
  await db.listing.createMany({ data: [
    { ...base, title: "Городской ВЕЛОСИПЕД", createdAt: new Date("2026-01-01") },
    { ...base, priceRub: 20000 },
    { ...base, categoryId: 2 },
    { ...base, cityId: 2 },
    { ...base, priceRub: 0 },
    { ...base, title: "Насос 100%_A" },
    { ...base, priceRub: 20001 },
  ] });
}, 30000);

afterAll(async () => {
  await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
  await db.$disconnect();
  vi.unstubAllEnvs();
});

const ids = (rows: { id: number }[]) => rows.map(row => row.id);
const filters = { search: " веЛоСипед ", categoryId: 1, cityId: 1, minPrice: 1000, maxPrice: 20000 };

it("preserves the array, default order and relations", async () => {
  const { body } = await api.get(path).expect(200);
  expect(ids(body)).toEqual([7, 6, 5, 4, 3, 2, 1]);
  expect(body[0]).toMatchObject({ category: { name: "Спорт" }, city: { name: "Пермь" } });
});

it("combines all filters with inclusive prices and case-insensitive substring search", async () => {
  expect(ids((await api.get(path).query(filters).expect(200)).body)).toEqual([2, 1]);
  expect(ids((await api.get(path).query({ maxPrice: 0 })).body)).toEqual([5]);
  expect(ids((await api.get(path).query({ search: "%_" })).body)).toEqual([6]);
});

it.each([
  ["price_asc", [5, 6, 4, 3, 1, 2, 7]],
  ["price_desc", [7, 2, 6, 4, 3, 1, 5]],
  ["newest", [1, 7, 6, 5, 4, 3, 2]],
] as const)("sorts by %s with deterministic ties", async (sort, expected) => {
  expect(ids((await api.get(path).query({ sort })).body)).toEqual(expected);
});

it("counts filtered rows before pagination", async () => {
  const { body } = await api.get(path).query({ ...filters, sort: "price_asc", page: 2, limit: 1 });
  expect(body).toMatchObject({ total: 2, page: 2, limit: 1, totalPages: 2 });
  expect(ids(body.items)).toEqual([2]);
});

it("returns the entire visible feed in one sorted query", async () => {
  const result = await api.get(path).query({ feed: 1, page: 2, limit: 2 }).expect(200);
  expect(ids(result.body.items)).toEqual([7, 6, 5, 4]);
  const cities = await api.get("/api/cities/counts").expect(200);
  expect(cities.body.reduce((total: number, row: { count: number }) => total + row.count, 0)).toBe(7);
});

it("defaults missing pagination fields and handles empty pages", async () => {
  expect((await api.get(path).query({ limit: 3 })).body).toMatchObject({ page: 1, totalPages: 3 });
  expect((await api.get(path).query({ page: 2 })).body).toEqual({
    page: 2, limit: 12, total: 7, totalPages: 1, items: [],
  });
  expect((await api.get(path).query({ cityId: 99, page: 1 })).body).toMatchObject({
    total: 0, totalPages: 0, items: [],
  });
});

it.each(["categoryId=0", "cityId=-1", "cityId=2147483648", "categoryId=abc", "minPrice=",
  "minPrice=-1", "maxPrice=1.5", "minPrice=3&maxPrice=2", "search=%20", "sort=old",
  "page=0", "limit=101", "limit=1&limit=2", "page=2147483647&limit=12", "foo=1",
])("rejects %s", async query => {
  const { body } = await api.get(path + "?" + query).expect(400);
  expect(body.errors[0].field).toBeTruthy();
});

it("keeps health, stats, directories and listing writes compatible", async ({ onTestFinished }) => {
  onTestFinished(async () => {
    await db.listing.deleteMany({ where: { id: { gt: 7 } } });
    await db.city.deleteMany({ where: { id: { gt: 2 } } });
    await db.category.deleteMany({ where: { id: { gt: 2 } } });
  });
  const login = { email: "editor@example.test", password: "example-pass" };
  await api.post("/api/auth/register").send({ ...login, name: "Редактор" }).expect(201);
  await db.user.update({ where: { email: login.email }, data: { role: "ADMIN" } });
  const result = await api.post("/api/auth/login").send(login).expect(200);
  const headers = { Authorization: "Bearer " + result.body.token };
  await api.get("/api/health").expect(200, { status: "ok" });
  await api.get("/api/stats").set(headers).expect(200, { listings: 7, cities: 2, categories: 2, pendingReports: 0 });
  for (const [resource, input] of [
    ["categories", { name: "Книги" }], ["cities", { name: "Казань", region: "Татарстан" }],
  ] as const) {
    const route = "/api/" + resource;
    const { body } = await api.post(route).set(headers).send(input).expect(201);
    await api.get(route + "/" + body.id).expect(200, body);
    await api.patch(route + "/" + body.id).set(headers).send({ name: "Новое" }).expect(200);
    expect((await api.get(route)).body[0]).toMatchObject({ id: body.id, name: "Новое" });
  }
  const input = { title: "Стол", description: "Дуб", categoryId: 1, cityId: 1, priceRub: 300 };
  await api.post(path).set(headers).send({ ...input, cityId: 999 }).expect(400);
  const { body } = await api.post(path).set(headers).send(input).expect(201);
  const detail = path + "/" + body.id;
  await api.get(detail).expect(200, body);
  await api.patch(detail).set(headers).send({}).expect(400);
  const updated = (await api.patch(detail).set(headers).send({ priceRub: 400 }).expect(200)).body;
  expect(updated).toMatchObject({ ...input, priceRub: 400, createdAt: body.createdAt });
  expect(Date.parse(updated.updatedAt)).toBeGreaterThan(Date.parse(body.updatedAt));
  await api.get(detail).expect(200, updated);
  await api.get(path + "/abc").expect(400);
  await api.get(path + "/999").expect(404);
});

it("keeps admin routes private and invalidates sessions on logout", async () => {
  const account = { email: "Test@example.org", password: "test-password", name: "Аня" };
  await api.post("/api/auth/register").send({ ...account, role: "ADMIN" }).expect(400);
  const { body } = await api.post("/api/auth/register").send(account).expect(201);
  expect(body.user).toEqual({ id: expect.any(Number), name: "Аня", email: "test@example.org", role: "USER" });
  await api.post("/api/auth/register").send({ ...account, email: "test@example.org" }).expect(409);
  await api.post("/api/auth/login").send({ email: account.email, password: "wrong-pass" }).expect(401);
  const headers = { Authorization: "Bearer " + body.token };
  await api.get("/api/auth/me").set(headers).expect(200, { ...body.user, favoriteIds: [] });
  await api.get("/api/stats").expect(401);
  await api.get("/api/stats").set(headers).expect(403);
  for (const route of ["/api/listings", "/api/cities", "/api/categories"]) {
    await api.post(route).send({}).expect(401);
    await api.patch(route + "/1").send({}).expect(401);
    await api.post(route).set(headers).send({}).expect(403);
    await api.patch(route + "/1").set(headers).send({}).expect(403);
  }
  await api.post("/api/auth/logout").set(headers).expect(204);
  await api.get("/api/auth/me").set(headers).expect(401);
});

it("isolates personal listings and favorites between accounts", async () => {
  async function register(email: string) {
    const { body } = await api.post("/api/auth/register")
      .send({ name: "Иван", email, password: "example-pass" }).expect(201);
    return { Authorization: "Bearer " + body.token };
  }
  const seller = await register("seller@example.org");
  const buyer = await register("buyer@example.org");
  const mine = "/api/me/listings";
  const favorites = "/api/me/favorites";
  const input = { title: "Книга", description: "Новая", priceRub: 0, cityId: 1, categoryId: 1 };
  await api.post(mine).send(input).expect(401);
  await api.post(mine).set(seller).send({ ...input, ownerId: 2 }).expect(400);
  const { body } = await api.post(mine).set(seller).send(input).expect(201);
  const url = mine + "/" + body.id;
  await api.get(mine).set(buyer).expect(200, []);
  await api.patch(url).set(buyer).send({ title: "Чужая" }).expect(404);
  await api.patch(url).set(seller).send({ priceRub: 200 }).expect(200);
  const changed = await api.get(path + "/" + body.id).expect(200);
  expect(changed.body).toMatchObject({ title: "Книга", priceRub: 200 });
  expect(changed.body.owner).toEqual({ name: "Иван" });
  const profile = await api.get("/api/sellers/" + changed.body.ownerId).expect(200);
  expect(profile.body).toEqual({ id: changed.body.ownerId, name: "Иван", listings: [changed.body] });
  await api.get("/api/sellers/999999").expect(404);
  const link = favorites + "/" + body.id;
  await api.put(link).expect(401);
  await api.put(link).set(seller).expect(400);
  await api.put(link).set(buyer).expect(204);
  await api.put(link).set(buyer).expect(204);
  await api.delete(link).set(seller).expect(204);
  await api.get(favorites).set(buyer).expect(200, [changed.body]);
  await api.delete(link).set(buyer).expect(204);
  await api.get(favorites).set(buyer).expect(200, []);

  await api.delete(url).expect(401);
  await api.delete(url).set(buyer).send({ ownerId: changed.body.ownerId }).expect(404);
  await api.get(path + "/" + body.id).expect(200);
  await api.put(link).set(buyer).expect(204);
  await api.delete(url).set(seller).expect(204);
  await api.delete(url).set(seller).expect(404);
  await api.get(path + "/" + body.id).expect(404);
  await api.get(mine).set(seller).expect(200, []);
  await api.get(favorites).set(buyer).expect(200, []);
});

it("keeps each buyer's chat private and lets the seller reply", async () => {
  async function account(name: string) {
    const { body } = await api.post("/api/auth/register")
      .send({ name, email: name + "@example.org", password: "example-pass" }).expect(201);
    return { id: body.user.id, headers: { Authorization: "Bearer " + body.token } };
  }
  const seller = await account("shop");
  const buyer = await account("client");
  const other = await account("other");
  const { body } = await api.post("/api/me/listings").set(seller.headers)
    .send({ title: "Книга", description: "Новая", priceRub: 50, categoryId: 1, cityId: 1 }).expect(201);
  const base = "/api/chats";
  const path = base + "/" + body.id + "/";
  const chat = path + buyer.id;
  const question = { text: "Ещё продаёте?" };
  await api.get(base).expect(401);
  await api.post(chat).send(question).expect(401);
  await api.post(path + seller.id).set(seller.headers).send(question).expect(400);
  await api.post(base + "/1/" + buyer.id).set(buyer.headers).send(question).expect(400);
  await api.post(chat).set(seller.headers).send(question).expect(404);
  await api.post(chat).set(buyer.headers).send({ text: "  " }).expect(400);
  await api.post(chat).set(buyer.headers).send({ ...question, senderId: other.id }).expect(400);
  await api.get(chat).set(buyer.headers).expect(200);
  await api.get(base).set(seller.headers).expect(200, []);
  await api.post(chat).set(buyer.headers).send(question).expect(201);
  await api.get(chat).set(other.headers).expect(403);
  await api.post(chat).set(other.headers).send(question).expect(403);
  await api.get(base).set(other.headers).expect(200, []);
  await api.post(chat).set(seller.headers).send({ text: "Да" }).expect(201);
  await api.post(path + other.id).set(other.headers).send(question).expect(201);
  const history = await api.get(chat).set(buyer.headers).expect(200);
  const next = await api.get(chat + "?after=" + history.body.messages[0].id).set(seller.headers).expect(200);
  expect(next.body.messages).toEqual([history.body.messages[1]]);
  await api.get(chat + "?after=abc").set(buyer.headers).expect(400);
  expect(history.body.messages).toMatchObject([
    { senderId: buyer.id, ...question }, { senderId: seller.id, text: "Да" },
  ]);
  expect((await api.get(base).set(seller.headers)).body).toHaveLength(2);
  expect((await api.get(base).set(buyer.headers)).body).toHaveLength(1);
});

it("allows only admins to remove listings and keeps existing conversations", async () => {
  async function register(name: string) {
    const { body } = await api.post("/api/auth/register")
      .send({ name, email: name + "@example.test", password: "example-pass" }).expect(201);
    return { id: body.user.id, headers: { Authorization: "Bearer " + body.token } };
  }
  const admin = await register("moderator");
  const buyer = await register("reader");
  const seller = await register("owner");
  await db.user.update({ where: { id: admin.id }, data: { role: "ADMIN" } });
  const { body } = await api.post("/api/me/listings").set(seller.headers)
    .send({ title: "Кресло", description: "Новое", priceRub: 500, categoryId: 1, cityId: 1 }).expect(201);
  const detail = path + "/" + body.id;
  const chat = "/api/chats/" + body.id + "/";
  const question = { text: "Можно забрать сегодня?" };
  await api.post(chat + buyer.id).set(buyer.headers).send(question).expect(201);
  await api.put("/api/me/favorites/" + body.id).set(buyer.headers).expect(204);
  await api.delete(detail).expect(401);
  await api.delete(detail).set(seller.headers).expect(403);
  await api.delete(path + "/abc").set(admin.headers).expect(400);
  await api.delete(detail).set(admin.headers).expect(204);
  await api.delete(detail).set(admin.headers).expect(404);
  await api.get(detail).expect(404);
  expect(ids((await api.get(path)).body)).not.toContain(body.id);
  await api.get("/api/me/listings").set(seller.headers).expect(200, []);
  await api.patch("/api/me/listings/" + body.id).set(seller.headers).send({ priceRub: 10 }).expect(404);
  await api.get("/api/me/favorites").set(buyer.headers).expect(200, []);
  await api.post(chat + admin.id).set(admin.headers).send(question).expect(404);
  const history = await api.get(chat + buyer.id).set(buyer.headers).expect(200);
  expect(history.body.messages).toMatchObject([question]);
});

it("lets only admins suspend and restore users without losing listings or chats", async () => {
  async function register(name: string) {
    const login = { email: name + "@example.test", password: "example-pass" };
    const { body } = await api.post("/api/auth/register").send({ name, ...login }).expect(201);
    return { login, id: body.user.id, headers: { Authorization: "Bearer " + body.token } };
  }
  const admin = await register("supervisor");
  const seller = await register("merchant");
  const buyer = await register("customer");
  await db.user.update({ where: { id: admin.id }, data: { role: "ADMIN" } });
  const users = "/api/users";
  const url = users + "/" + seller.id;
  const block = { blocked: true, reason: "  Спам  " };
  await api.get(users).expect(401);
  await api.get(users).set(buyer.headers).expect(403);
  const accounts = (await api.get(users).set(admin.headers).expect(200)).body;
  expect(ids(accounts)).not.toContain(admin.id);
  expect(accounts.find((u: { id: number }) => u.id === seller.id)).toEqual({
    id: seller.id, name: "merchant", email: seller.login.email, blocked: false, blockReason: null,
  });
  await api.patch(url).send(block).expect(401);
  await api.patch(url).set(buyer.headers).send(block).expect(403);
  await api.patch(users + "/" + admin.id).set(admin.headers).send(block).expect(404);
  await api.patch(url).set(admin.headers).send({ ...block, role: "ADMIN" }).expect(400);
  const { body } = await api.post("/api/me/listings").set(seller.headers)
    .send({ title: "Тумба", description: "Новая", priceRub: 250, cityId: 1, categoryId: 1 }).expect(201);
  const detail = path + "/" + body.id;
  const chat = "/api/chats/" + body.id + "/" + buyer.id;
  const message = { text: "Добрый день!" };
  await api.post(chat).set(buyer.headers).send(message).expect(201);
  await api.put("/api/me/favorites/" + body.id).set(buyer.headers).expect(204);
  for (const reason of [undefined, "", "   ", "a".repeat(501)]) {
    await api.patch(url).set(admin.headers).send({ blocked: true, reason }).expect(400);
  }
  await api.patch(url).set(admin.headers).send(block).expect(204);
  const updated = await api.get(users).set(admin.headers).expect(200);
  expect(updated.body).toContainEqual(expect.objectContaining({ id: seller.id, blockReason: "Спам" }));
  await api.get("/api/auth/me").set(seller.headers).expect(401);
  await api.post("/api/auth/login").send({ ...seller.login, password: "wrong-pass" }).expect(401);
  await api.post("/api/auth/login").send(seller.login).expect(403, {
    message: "Аккаунт заблокирован администратором. Причина: Спам",
  });
  await api.get(detail).expect(404);
  await api.get("/api/sellers/" + seller.id).expect(404);
  expect(ids((await api.get(path)).body)).not.toContain(body.id);
  await api.get("/api/me/favorites").set(buyer.headers).expect(200, []);
  await api.post(chat).set(buyer.headers).send(message).expect(404);
  expect((await api.get(chat).set(buyer.headers).expect(200)).body.messages).toMatchObject([message]);
  await api.patch(url).set(admin.headers).send({ blocked: false }).expect(204);
  await api.get("/api/auth/me").set(seller.headers).expect(401);
  const restored = await db.user.findUniqueOrThrow({ where: { id: seller.id } });
  expect(restored.blockReason).toBeNull();
  await api.post("/api/auth/login").send(seller.login).expect(200);
  await api.get(detail).expect(200, body);
  await api.get("/api/me/favorites").set(buyer.headers).expect(200, [body]);
  await api.post(chat).set(buyer.headers).send(message).expect(201);
});

it("keeps reports private and applies each moderation decision once", async () => {
  async function account(name: string) {
    const { body } = await api.post("/api/auth/register")
      .send({ name, email: name + "@example.test", password: "example-pass" }).expect(201);
    return { id: body.user.id, headers: { Authorization: "Bearer " + body.token } };
  }
  const admin = await account("reviewer");
  const user = await account("reporter");
  const owner = await account("seller2");
  await db.user.update({ where: { id: admin.id }, data: { role: "ADMIN" } });
  const { body } = await api.post("/api/me/listings").set(owner.headers)
    .send({ title: "Кофеварка", description: "Новая", priceRub: 800, cityId: 1, categoryId: 1 }).expect(201);
  const reports = "/api/reports";
  const input = { listingId: body.id, reason: "Требуют предоплату" };
  const submit = () => api.post(reports).set(user.headers).send(input);
  await api.post(reports).send(input).expect(401);
  await api.post(reports).set(owner.headers).send(input).expect(400);
  for (const reason of ["  ", "x".repeat(1001)]) {
    await api.post(reports).set(user.headers).send({ ...input, reason }).expect(400);
  }
  await api.post(reports).set(user.headers).send({ ...input, reporterId: admin.id }).expect(400);
  const attempts = await Promise.all([submit(), submit()]);
  expect(attempts.map(r => r.status).sort()).toEqual([201, 409]);
  await api.get(reports).expect(401);
  await api.get(reports).set(owner.headers).expect(403);
  await api.get(reports + "?view=history").set(user.headers).expect(403);
  const queue = async () => (await api.get(reports).set(admin.headers).expect(200)).body;
  const [first] = await queue();
  expect(first).toMatchObject({ ...input, reporterId: user.id, status: "PENDING" });
  expect((await api.get("/api/stats").set(admin.headers)).body.pendingReports).toBe(1);
  const firstUrl = reports + "/" + first.id;
  await api.patch(firstUrl).set(user.headers).send({ status: "UPHELD" }).expect(403);
  await api.patch(firstUrl).set(admin.headers).send({ status: "PENDING" }).expect(400);
  await api.patch(firstUrl).set(admin.headers).send({ status: "DISMISSED" }).expect(204);
  await api.patch(firstUrl).set(admin.headers).send({ status: "UPHELD" }).expect(404);
  await api.get(path + "/" + body.id).expect(200, body);
  await submit().expect(201);
  const [second] = await queue();
  const decide = () => api.patch(reports + "/" + second.id).set(admin.headers).send({ status: "UPHELD" });
  const decisions = await Promise.all([decide(), decide()]);
  expect(decisions.map(r => r.status).sort()).toEqual([204, 404]);
  await api.get(path + "/" + body.id).expect(404);
  await submit().expect(404);
  expect(await queue()).toEqual([]);
  const history = await api.get(reports + "?view=history").set(admin.headers).expect(200);
  expect(history.body).toMatchObject([
    { status: "UPHELD", reviewerId: admin.id, reviewedAt: expect.any(String) },
    { status: "DISMISSED", reviewerId: admin.id },
  ]);
});
