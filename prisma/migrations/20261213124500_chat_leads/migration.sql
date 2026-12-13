-- CreateEnum
CREATE TYPE "ChatVisitorType" AS ENUM ('BUSINESS_CLIENT', 'SUPPLIER', 'GENERAL_INQUIRY');

-- CreateEnum
CREATE TYPE "ChatLeadStatus" AS ENUM ('NEW', 'CONTACTED', 'CLOSED');

-- CreateTable
CREATE TABLE "chat_lead" (
    "id" TEXT NOT NULL,
    "conversationHash" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "companyOrBusiness" TEXT,
    "visitorType" "ChatVisitorType" NOT NULL DEFAULT 'GENERAL_INQUIRY',
    "interest" TEXT,
    "budgetOrScale" TEXT,
    "summary" TEXT,
    "status" "ChatLeadStatus" NOT NULL DEFAULT 'NEW',
    "privacyNoticeVersion" TEXT NOT NULL,
    "privacyAcceptedAt" TIMESTAMP(3) NOT NULL,
    "lastActivityAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "chat_lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chat_lead_notification" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "availableAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deliveredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chat_lead_notification_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "chat_lead_conversationHash_key" ON "chat_lead"("conversationHash");

-- CreateIndex
CREATE INDEX "chat_lead_status_createdAt_idx" ON "chat_lead"("status", "createdAt");

-- CreateIndex
CREATE INDEX "chat_lead_lastActivityAt_idx" ON "chat_lead"("lastActivityAt");

-- CreateIndex
CREATE UNIQUE INDEX "chat_lead_notification_leadId_key" ON "chat_lead_notification"("leadId");

-- CreateIndex
CREATE INDEX "chat_lead_notification_deliveredAt_availableAt_idx" ON "chat_lead_notification"("deliveredAt", "availableAt");

-- AddForeignKey
ALTER TABLE "chat_lead_notification" ADD CONSTRAINT "chat_lead_notification_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "chat_lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
