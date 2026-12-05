-- CreateEnum
CREATE TYPE "SheetStatus" AS ENUM ('RECEIVED', 'VALIDATING', 'READY_FOR_SCORING', 'SCORING', 'SCORED', 'REJECTED');

-- CreateEnum
CREATE TYPE "ObjectionStatus" AS ENUM ('SUBMITTED', 'UNDER_REVIEW', 'UPHELD', 'REJECTED');

-- CreateEnum
CREATE TYPE "ResultStatus" AS ENUM ('DRAFT', 'SCHEDULED', 'PUBLISHED', 'SUPERSEDED');

-- CreateTable
CREATE TABLE "answer_sheets" (
    "id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "exam_shift_id" UUID NOT NULL,
    "storage_key" TEXT NOT NULL,
    "checksum" TEXT NOT NULL,
    "status" "SheetStatus" NOT NULL DEFAULT 'RECEIVED',
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "scored_at" TIMESTAMP(3),

    CONSTRAINT "answer_sheets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "answer_keys" (
    "id" UUID NOT NULL,
    "exam_shift_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "questions" JSONB NOT NULL,
    "is_final" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "answer_keys_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scoring_records" (
    "id" UUID NOT NULL,
    "answer_sheet_id" UUID NOT NULL,
    "answer_key_id" UUID NOT NULL,
    "normalization_version" INTEGER NOT NULL,
    "raw_score" DECIMAL(10,2) NOT NULL,
    "normalized_score" DECIMAL(10,2),
    "question_breakdown" JSONB NOT NULL,
    "scored_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "scoring_records_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "objections" (
    "id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "question_number" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "evidence_key" TEXT,
    "status" "ObjectionStatus" NOT NULL DEFAULT 'SUBMITTED',
    "refund_payment_id" UUID,
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "objections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "result_publications" (
    "id" UUID NOT NULL,
    "revision" INTEGER NOT NULL,
    "answer_key_version" INTEGER NOT NULL,
    "normalization_version" INTEGER NOT NULL,
    "status" "ResultStatus" NOT NULL DEFAULT 'DRAFT',
    "reason" TEXT,
    "scheduled_at" TIMESTAMP(3),
    "published_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "result_publications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "candidate_results" (
    "id" UUID NOT NULL,
    "publication_id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "raw_score" DECIMAL(10,2) NOT NULL,
    "normalized_score" DECIMAL(10,2) NOT NULL,
    "wrong_answers" INTEGER NOT NULL DEFAULT 0,
    "rank" INTEGER,
    "published_at" TIMESTAMP(3),

    CONSTRAINT "candidate_results_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "answer_sheets_status_uploaded_at_idx" ON "answer_sheets"("status", "uploaded_at");

-- CreateIndex
CREATE UNIQUE INDEX "answer_sheets_exam_shift_id_candidate_id_key" ON "answer_sheets"("exam_shift_id", "candidate_id");

-- CreateIndex
CREATE UNIQUE INDEX "answer_sheets_exam_shift_id_checksum_key" ON "answer_sheets"("exam_shift_id", "checksum");

-- CreateIndex
CREATE INDEX "answer_keys_exam_shift_id_is_final_idx" ON "answer_keys"("exam_shift_id", "is_final");

-- CreateIndex
CREATE UNIQUE INDEX "answer_keys_exam_shift_id_version_key" ON "answer_keys"("exam_shift_id", "version");

-- CreateIndex
CREATE INDEX "scoring_records_normalized_score_idx" ON "scoring_records"("normalized_score");

-- CreateIndex
CREATE UNIQUE INDEX "scoring_records_answer_sheet_id_answer_key_id_normalization_key" ON "scoring_records"("answer_sheet_id", "answer_key_id", "normalization_version");

-- CreateIndex
CREATE UNIQUE INDEX "objections_refund_payment_id_key" ON "objections"("refund_payment_id");

-- CreateIndex
CREATE INDEX "objections_candidate_id_status_idx" ON "objections"("candidate_id", "status");

-- CreateIndex
CREATE INDEX "result_publications_status_scheduled_at_idx" ON "result_publications"("status", "scheduled_at");

-- CreateIndex
CREATE UNIQUE INDEX "result_publications_revision_key" ON "result_publications"("revision");

-- CreateIndex
CREATE INDEX "candidate_results_publication_id_rank_idx" ON "candidate_results"("publication_id", "rank");

-- CreateIndex
CREATE UNIQUE INDEX "candidate_results_publication_id_candidate_id_key" ON "candidate_results"("publication_id", "candidate_id");

-- AddForeignKey
ALTER TABLE "scoring_records" ADD CONSTRAINT "scoring_records_answer_sheet_id_fkey" FOREIGN KEY ("answer_sheet_id") REFERENCES "answer_sheets"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scoring_records" ADD CONSTRAINT "scoring_records_answer_key_id_fkey" FOREIGN KEY ("answer_key_id") REFERENCES "answer_keys"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
