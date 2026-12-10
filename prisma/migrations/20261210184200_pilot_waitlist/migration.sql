CREATE TABLE "pilot_waitlist_entry" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT,
    "categoryId" TEXT,
    "cityId" TEXT,
    "targetSupplierId" TEXT,
    "utmSource" TEXT,
    "utmMedium" TEXT,
    "utmCampaign" TEXT,
    "consentAcceptedAt" TIMESTAMP(3) NOT NULL,
    "notifiedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "pilot_waitlist_entry_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "pilot_waitlist_entry_email_categoryId_cityId_key"
ON "pilot_waitlist_entry"("email", "categoryId", "cityId");

CREATE INDEX "pilot_waitlist_entry_createdAt_idx"
ON "pilot_waitlist_entry"("createdAt");

CREATE INDEX "pilot_waitlist_entry_targetSupplierId_createdAt_idx"
ON "pilot_waitlist_entry"("targetSupplierId", "createdAt");

ALTER TABLE "pilot_waitlist_entry"
ADD CONSTRAINT "pilot_waitlist_entry_categoryId_fkey"
FOREIGN KEY ("categoryId") REFERENCES "category"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "pilot_waitlist_entry"
ADD CONSTRAINT "pilot_waitlist_entry_cityId_fkey"
FOREIGN KEY ("cityId") REFERENCES "city"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "pilot_waitlist_entry"
ADD CONSTRAINT "pilot_waitlist_entry_targetSupplierId_fkey"
FOREIGN KEY ("targetSupplierId") REFERENCES "supplier"("id")
ON DELETE SET NULL ON UPDATE CASCADE;
