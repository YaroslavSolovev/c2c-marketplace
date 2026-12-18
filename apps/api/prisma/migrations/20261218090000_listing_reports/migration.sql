CREATE TYPE "ReportStatus" AS ENUM ('PENDING', 'DISMISSED', 'UPHELD');

CREATE TABLE "Report" (
  "id" SERIAL PRIMARY KEY,
  "listingId" INTEGER NOT NULL REFERENCES "Listing"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "reporterId" INTEGER NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "reviewerId" INTEGER REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "reason" VARCHAR(1000) NOT NULL,
  "status" "ReportStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reviewedAt" TIMESTAMP(3)
);

CREATE INDEX "Report_status_createdAt_idx" ON "Report"("status", "createdAt");
-- Одновременно у пользователя может быть только одна открытая жалоба на товар.
CREATE UNIQUE INDEX "Report_pending_unique" ON "Report"("listingId", "reporterId")
  WHERE "status" = 'PENDING';
