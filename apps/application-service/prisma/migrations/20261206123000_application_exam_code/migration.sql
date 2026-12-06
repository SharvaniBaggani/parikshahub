ALTER TABLE "applications" ADD COLUMN "exam_code" TEXT;
CREATE INDEX "applications_candidate_id_exam_code_idx" ON "applications"("candidate_id", "exam_code");
