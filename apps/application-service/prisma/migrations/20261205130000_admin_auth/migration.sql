CREATE TYPE "AdminRole" AS ENUM ('SUPER_ADMIN', 'EXAM_ADMIN', 'ASSESSMENT_ADMIN', 'FINANCE_ADMIN');
CREATE TABLE "admin_users" ("id" UUID NOT NULL, "email" TEXT NOT NULL, "password_hash" TEXT NOT NULL, "display_name" TEXT NOT NULL, "role" "AdminRole" NOT NULL, "active" BOOLEAN NOT NULL DEFAULT true, "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updated_at" TIMESTAMP(3) NOT NULL, CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");
CREATE TABLE "admin_sessions" ("id" UUID NOT NULL, "admin_id" UUID NOT NULL, "token_hash" TEXT NOT NULL, "expires_at" TIMESTAMP(3) NOT NULL, "revoked_at" TIMESTAMP(3), "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, CONSTRAINT "admin_sessions_pkey" PRIMARY KEY ("id"));
CREATE UNIQUE INDEX "admin_sessions_token_hash_key" ON "admin_sessions"("token_hash");
CREATE INDEX "admin_sessions_admin_id_revoked_at_idx" ON "admin_sessions"("admin_id", "revoked_at");
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
