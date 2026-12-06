ALTER TABLE "centres" ADD COLUMN "code" TEXT;
ALTER TABLE "centres" ADD COLUMN "state" TEXT;
ALTER TABLE "centres" ADD COLUMN "contact_name" TEXT;
ALTER TABLE "centres" ADD COLUMN "contact_phone" TEXT;
ALTER TABLE "centres" ADD COLUMN "contact_email" TEXT;
CREATE UNIQUE INDEX "centres_code_key" ON "centres"("code");
