ALTER TABLE "candidates" ADD COLUMN "gender" TEXT;
ALTER TABLE "candidates" ADD COLUMN "permanent_address" JSONB;
ALTER TABLE "candidates" ADD COLUMN "current_address" JSONB;
ALTER TABLE "candidates" ADD COLUMN "education" JSONB;
ALTER TABLE "candidates" ADD COLUMN "identity" JSONB;
ALTER TABLE "candidates" ADD COLUMN "photograph_key" TEXT;
ALTER TABLE "candidates" ADD COLUMN "signature_key" TEXT;
ALTER TABLE "candidates" ADD COLUMN "document_keys" JSONB;
