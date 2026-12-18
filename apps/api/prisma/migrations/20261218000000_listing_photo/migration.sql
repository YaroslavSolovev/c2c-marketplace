ALTER TABLE "Listing" ADD COLUMN "photo" BYTEA, ADD COLUMN "photoId" UUID;
CREATE UNIQUE INDEX "Listing_photoId_key" ON "Listing"("photoId");
