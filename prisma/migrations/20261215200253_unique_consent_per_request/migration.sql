/*
  Warnings:

  - A unique constraint covering the columns `[requestId]` on the table `consent_records` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateIndex
CREATE UNIQUE INDEX "consent_records_requestId_key" ON "consent_records"("requestId");
