ALTER TABLE "answer_sheets" ADD COLUMN "file_size" INTEGER;
ALTER TABLE "answer_sheets" ADD COLUMN "scan_metadata" JSONB;
ALTER TABLE "answer_keys" ADD COLUMN "locked_at" TIMESTAMP(3);
ALTER TABLE "answer_keys" ADD COLUMN "scoring_rules" JSONB;
ALTER TABLE "objections" ADD COLUMN "resolution" TEXT;
CREATE TABLE "assessment_audits" ("id" UUID NOT NULL, "candidate_id" UUID, "entity_type" TEXT NOT NULL, "entity_id" UUID NOT NULL, "action" TEXT NOT NULL, "metadata" JSONB, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "assessment_audits_pkey" PRIMARY KEY ("id"));
CREATE INDEX "assessment_audits_entity_type_entity_id_created_at_idx" ON "assessment_audits"("entity_type", "entity_id", "created_at");
