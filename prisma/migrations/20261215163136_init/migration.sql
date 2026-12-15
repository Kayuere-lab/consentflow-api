-- CreateEnum
CREATE TYPE "ConsultationStatus" AS ENUM ('RECEIVED', 'AWAITING_CONSENT', 'AUTHORIZED', 'DENIED', 'PROCESSING', 'COMPLETED', 'FAILED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "ConsentDecision" AS ENUM ('AUTHORIZED', 'DENIED');

-- CreateEnum
CREATE TYPE "ConsentChannel" AS ENUM ('WHATSAPP');

-- CreateEnum
CREATE TYPE "WebhookStatus" AS ENUM ('RECEIVED', 'PROCESSED', 'FAILED');

-- CreateEnum
CREATE TYPE "CallbackStatus" AS ENUM ('PENDING', 'PROCESSING', 'DELIVERED', 'FAILED');

-- CreateTable
CREATE TABLE "consultation_requests" (
    "id" UUID NOT NULL,
    "externalReference" TEXT,
    "idempotencyKey" TEXT,
    "cpfCiphertext" TEXT NOT NULL,
    "phoneCiphertext" TEXT NOT NULL,
    "encryptionKeyVersion" TEXT NOT NULL,
    "status" "ConsultationStatus" NOT NULL DEFAULT 'RECEIVED',
    "consultationResult" JSONB,
    "resultCode" TEXT,
    "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "expiresAt" TIMESTAMP(3),

    CONSTRAINT "consultation_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consent_records" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "decision" "ConsentDecision" NOT NULL,
    "channel" "ConsentChannel" NOT NULL DEFAULT 'WHATSAPP',
    "noticeVersion" TEXT NOT NULL,
    "noticeText" TEXT NOT NULL,
    "providerMessageId" TEXT,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "webhook_events" (
    "id" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "providerEventId" TEXT NOT NULL,
    "requestId" UUID,
    "payload" JSONB NOT NULL,
    "status" "WebhookStatus" NOT NULL DEFAULT 'RECEIVED',
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processedAt" TIMESTAMP(3),
    "lastError" TEXT,

    CONSTRAINT "webhook_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "callback_deliveries" (
    "id" UUID NOT NULL,
    "requestId" UUID NOT NULL,
    "status" "CallbackStatus" NOT NULL DEFAULT 'PENDING',
    "payload" JSONB NOT NULL,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "nextAttemptAt" TIMESTAMP(3),
    "deliveredAt" TIMESTAMP(3),
    "responseStatus" INTEGER,
    "lastError" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "callback_deliveries_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "consultation_requests_idempotencyKey_key" ON "consultation_requests"("idempotencyKey");

-- CreateIndex
CREATE INDEX "consultation_requests_status_createdAt_idx" ON "consultation_requests"("status", "createdAt");

-- CreateIndex
CREATE INDEX "consultation_requests_externalReference_idx" ON "consultation_requests"("externalReference");

-- CreateIndex
CREATE UNIQUE INDEX "consent_records_providerMessageId_key" ON "consent_records"("providerMessageId");

-- CreateIndex
CREATE INDEX "consent_records_requestId_decidedAt_idx" ON "consent_records"("requestId", "decidedAt");

-- CreateIndex
CREATE INDEX "webhook_events_status_receivedAt_idx" ON "webhook_events"("status", "receivedAt");

-- CreateIndex
CREATE UNIQUE INDEX "webhook_events_provider_providerEventId_key" ON "webhook_events"("provider", "providerEventId");

-- CreateIndex
CREATE INDEX "callback_deliveries_status_nextAttemptAt_idx" ON "callback_deliveries"("status", "nextAttemptAt");

-- CreateIndex
CREATE INDEX "callback_deliveries_requestId_idx" ON "callback_deliveries"("requestId");

-- AddForeignKey
ALTER TABLE "consent_records" ADD CONSTRAINT "consent_records_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "consultation_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "webhook_events" ADD CONSTRAINT "webhook_events_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "consultation_requests"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "callback_deliveries" ADD CONSTRAINT "callback_deliveries_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "consultation_requests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
