ALTER TABLE "candidates" ADD COLUMN "password_hash" TEXT NOT NULL DEFAULT 'REPLACE_WITH_REGISTRATION_HASH';
CREATE TABLE "refresh_tokens" (
  "id" UUID NOT NULL, "candidate_id" UUID NOT NULL, "token_hash" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL, "revoked_at" TIMESTAMP(3), "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "refresh_tokens_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "refresh_tokens_token_hash_key" ON "refresh_tokens"("token_hash");
CREATE INDEX "refresh_tokens_candidate_id_revoked_at_idx" ON "refresh_tokens"("candidate_id", "revoked_at");
CREATE TABLE "waiver_audits" (
  "id" UUID NOT NULL, "application_id" UUID NOT NULL, "candidate_id" UUID NOT NULL, "reason" TEXT NOT NULL, "eligible" BOOLEAN NOT NULL, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "waiver_audits_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "waiver_audits_application_id_created_at_idx" ON "waiver_audits"("application_id", "created_at");
CREATE TABLE "audit_logs" (
  "id" UUID NOT NULL, "candidate_id" UUID, "action" TEXT NOT NULL, "entity_type" TEXT NOT NULL, "entity_id" TEXT NOT NULL, "metadata" JSONB, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "audit_logs_entity_type_entity_id_created_at_idx" ON "audit_logs"("entity_type", "entity_id", "created_at");
ALTER TABLE "refresh_tokens" ADD CONSTRAINT "refresh_tokens_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "waiver_audits" ADD CONSTRAINT "waiver_audits_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_candidate_id_fkey" FOREIGN KEY ("candidate_id") REFERENCES "candidates"("id") ON DELETE SET NULL ON UPDATE CASCADE;
