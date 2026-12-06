ALTER TABLE "payments" ADD COLUMN "receipt_number" TEXT;
CREATE UNIQUE INDEX "payments_receipt_number_key" ON "payments"("receipt_number");
