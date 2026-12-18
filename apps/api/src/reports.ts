import { Router } from "express";
import { z } from "zod";
import { requireAdmin, requireUser } from "./auth.js";
import { db } from "./db.js";
import { visibleListing } from "./listings.js";

export const reports = Router();
const id = z.int32().positive();
const complaint = z.strictObject({
  listingId: id,
  reason: z.string().trim().min(1).max(1000).regex(/^[^\0]+$/),
});

reports.post("/", requireUser, async (req, res) => {
  const { listingId, reason } = complaint.parse(req.body);
  const reporterId = res.locals.user.id;
  const item = await db.listing.findUniqueOrThrow({
    where: { id: listingId, ...visibleListing },
    select: { ownerId: true },
  });
  if (item.ownerId === reporterId) {
    return res.status(400).json({ message: "Нельзя пожаловаться на своё объявление." });
  }

  const result = await db.report.createMany({
    data: [{ listingId, reporterId, reason }], skipDuplicates: true,
  });
  if (!result.count) return res.status(409).json({ message: "Ваша жалоба уже на рассмотрении." });
  res.sendStatus(201);
});

reports.get("/", requireAdmin, async (req, res) => {
  const history = z.enum(["new", "history"]).default("new").parse(req.query.view) === "history";
  const rows = await db.report.findMany({
    where: { reviewedAt: history ? { not: null } : null },
    orderBy: history ? { reviewedAt: "desc" } : { id: "asc" },
    include: {
      listing: { select: { id: true, title: true, deletedAt: true, owner: { select: { name: true, blocked: true } } } },
      reporter: { select: { name: true } },
      reviewer: { select: { name: true } },
    },
  });
  res.set("Cache-Control", "no-store").json(rows);
});

reports.patch("/:id", requireAdmin, async (req, res) => {
  const reportId = z.string().regex(/^[1-9]\d*$/).transform(Number).pipe(id).parse(req.params.id);
  const { status } = z.strictObject({ status: z.enum(["DISMISSED", "UPHELD"]) }).parse(req.body);
  const reviewedAt = new Date();
  // Решение и снятие объявления сохраняются вместе, даже если два администратора открыли одну жалобу.
  await db.$transaction(async tx => {
    const report = await tx.report.update({
      where: { id: reportId, status: "PENDING" },
      data: { status, reviewedAt, reviewerId: res.locals.user.id },
      select: { listingId: true },
    });
    if (status === "UPHELD") {
      await tx.listing.updateMany({
        where: { id: report.listingId, deletedAt: null },
        data: { deletedAt: reviewedAt },
      });
    }
  });
  res.sendStatus(204);
});
