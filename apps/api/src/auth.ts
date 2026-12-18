import { createHash, randomBytes } from "node:crypto";
import { Router, type Request, type RequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { visibleListing } from "./listings.js";
import { db } from "./db.js";
import { hashPassword, verifyPassword } from "./password.js";

export const auth = Router();
const credentials = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(8).max(128),
});
const registration = credentials.extend({ name: z.string().trim().min(1).max(60) });
const publicFields = { id: true, name: true, email: true, role: true };

function digest(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

async function startSession(userId: number) {
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 86400000);
  await db.session.deleteMany({ where: { expiresAt: { lte: new Date() } } });
  await db.session.create({ data: { userId, tokenHash: digest(token), expiresAt } });
  return { token, expiresAt };
}

function tokenFrom(req: Request) {
  return req.get("authorization")?.match(/^Bearer ([a-f0-9]{64})$/)?.[1];
}

async function currentUser(req: Request) {
  const token = tokenFrom(req);
  if (!token) return null;
  const session = await db.session.findUnique({
    where: { tokenHash: digest(token), user: { blocked: false } },
    include: { user: { select: publicFields } },
  });
  return session && session.expiresAt > new Date() ? session.user : null;
}

export const requireUser: RequestHandler = async (req, res, next) => {
  const user = await currentUser(req);
  if (!user) return res.status(401).json({ message: "Войдите в аккаунт." });
  res.locals.user = user;
  res.set("Cache-Control", "no-store");
  next();
};

export const requireAdmin: RequestHandler = async (req, res, next) => {
  const user = await currentUser(req);
  if (!user) return res.status(401).json({ message: "Войдите в аккаунт." });
  if (user.role !== "ADMIN") return res.status(403).json({ message: "Доступ только для администратора." });
  res.locals.user = user;
  next();
};

auth.use((_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

auth.post("/register", async (req, res) => {
  const { name, email, password } = registration.parse(req.body);
  const passwordHash = await hashPassword(password);
  try {
    const user = await db.user.create({ data: { name, email, passwordHash }, select: publicFields });
    res.status(201).json({ user, ...await startSession(user.id) });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return res.status(409).json({ message: "Аккаунт с этой почтой уже существует." });
    }
    throw error;
  }
});

auth.post("/login", async (req, res) => {
  const { email, password } = credentials.parse(req.body);
  const account = await db.user.findUnique({ where: { email } });
  if (!account || !await verifyPassword(password, account.passwordHash)) {
    return res.status(401).json({ message: "Неверная почта или пароль." });
  }
  if (account.blocked) {
    const reason = account.blockReason ? " Причина: " + account.blockReason : "";
    return res.status(403).json({ message: "Аккаунт заблокирован администратором." + reason });
  }
  const { id, name, role } = account;
  res.json({ user: { id, name, email, role }, ...await startSession(id) });
});

auth.get("/me", requireUser, async (_req, res) => {
  const user = res.locals.user;
  const rows = await db.favorite.findMany({ where: { userId: user.id, listing: visibleListing }, select: { listingId: true } });
  res.json({ ...user, favoriteIds: rows.map(row => row.listingId) });
});

auth.post("/logout", async (req, res) => {
  const token = tokenFrom(req);
  if (token) await db.session.deleteMany({ where: { tokenHash: digest(token) } });
  res.sendStatus(204);
});
