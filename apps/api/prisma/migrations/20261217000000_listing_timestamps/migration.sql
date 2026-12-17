-- Existing listings have no recorded history. Give both timestamps the migration time.
ALTER TABLE "Listing"
    ADD COLUMN "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ADD COLUMN "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;

-- Prisma supplies updatedAt on inserts and updates.
ALTER TABLE "Listing" ALTER COLUMN "updatedAt" DROP DEFAULT;
