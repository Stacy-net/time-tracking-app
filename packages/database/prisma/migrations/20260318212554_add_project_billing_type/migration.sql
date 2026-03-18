-- CreateEnum
CREATE TYPE "ProjectBillingType" AS ENUM ('BILLABLE', 'NON_BILLABLE');

-- AlterTable
ALTER TABLE "project" ADD COLUMN     "billing_type" "ProjectBillingType" NOT NULL DEFAULT 'BILLABLE';
