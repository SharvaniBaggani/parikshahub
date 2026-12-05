-- CreateEnum
CREATE TYPE "ShiftStatus" AS ENUM ('SCHEDULED', 'OPEN', 'FULL', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "AllocationStatus" AS ENUM ('ALLOCATED', 'CANCELLED', 'REASSIGNED');

-- CreateEnum
CREATE TYPE "AdmitCardStatus" AS ENUM ('GENERATED', 'ISSUED', 'REVOKED', 'SUPERSEDED');

-- CreateTable
CREATE TABLE "districts" (
    "id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,

    CONSTRAINT "districts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "centres" (
    "id" UUID NOT NULL,
    "district_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "address" TEXT NOT NULL,
    "total_capacity" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "centres_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "exam_shifts" (
    "id" UUID NOT NULL,
    "centre_id" UUID NOT NULL,
    "shift_number" INTEGER NOT NULL,
    "exam_date" DATE NOT NULL,
    "start_time" TIMESTAMP(3) NOT NULL,
    "end_time" TIMESTAMP(3) NOT NULL,
    "capacity" INTEGER NOT NULL,
    "allocated_seats" INTEGER NOT NULL DEFAULT 0,
    "status" "ShiftStatus" NOT NULL DEFAULT 'SCHEDULED',

    CONSTRAINT "exam_shifts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "seat_allocations" (
    "id" UUID NOT NULL,
    "candidate_id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "exam_shift_id" UUID NOT NULL,
    "seat_number" TEXT NOT NULL,
    "status" "AllocationStatus" NOT NULL DEFAULT 'ALLOCATED',
    "allocation_version" INTEGER NOT NULL DEFAULT 1,
    "allocated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "seat_allocations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admit_cards" (
    "id" UUID NOT NULL,
    "allocation_id" UUID NOT NULL,
    "version" INTEGER NOT NULL,
    "document_key" TEXT NOT NULL,
    "qr_token_hash" TEXT NOT NULL,
    "status" "AdmitCardStatus" NOT NULL DEFAULT 'GENERATED',
    "issued_at" TIMESTAMP(3),
    "revoked_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admit_cards_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "districts_name_key" ON "districts"("name");

-- CreateIndex
CREATE UNIQUE INDEX "districts_code_key" ON "districts"("code");

-- CreateIndex
CREATE INDEX "centres_district_id_idx" ON "centres"("district_id");

-- CreateIndex
CREATE INDEX "exam_shifts_exam_date_status_idx" ON "exam_shifts"("exam_date", "status");

-- CreateIndex
CREATE UNIQUE INDEX "exam_shifts_centre_id_exam_date_shift_number_key" ON "exam_shifts"("centre_id", "exam_date", "shift_number");

-- CreateIndex
CREATE UNIQUE INDEX "seat_allocations_application_id_key" ON "seat_allocations"("application_id");

-- CreateIndex
CREATE INDEX "seat_allocations_candidate_id_idx" ON "seat_allocations"("candidate_id");

-- CreateIndex
CREATE INDEX "seat_allocations_exam_shift_id_status_idx" ON "seat_allocations"("exam_shift_id", "status");

-- CreateIndex
CREATE UNIQUE INDEX "seat_allocations_exam_shift_id_seat_number_key" ON "seat_allocations"("exam_shift_id", "seat_number");

-- CreateIndex
CREATE UNIQUE INDEX "admit_cards_qr_token_hash_key" ON "admit_cards"("qr_token_hash");

-- CreateIndex
CREATE INDEX "admit_cards_status_idx" ON "admit_cards"("status");

-- CreateIndex
CREATE UNIQUE INDEX "admit_cards_allocation_id_version_key" ON "admit_cards"("allocation_id", "version");

-- AddForeignKey
ALTER TABLE "centres" ADD CONSTRAINT "centres_district_id_fkey" FOREIGN KEY ("district_id") REFERENCES "districts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "exam_shifts" ADD CONSTRAINT "exam_shifts_centre_id_fkey" FOREIGN KEY ("centre_id") REFERENCES "centres"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "seat_allocations" ADD CONSTRAINT "seat_allocations_exam_shift_id_fkey" FOREIGN KEY ("exam_shift_id") REFERENCES "exam_shifts"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admit_cards" ADD CONSTRAINT "admit_cards_allocation_id_fkey" FOREIGN KEY ("allocation_id") REFERENCES "seat_allocations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
