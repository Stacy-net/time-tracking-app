/*
  Warnings:

  - You are about to alter the column `hours` on the `TimeFrame` table. The data in that column could be lost. The data in that column will be cast from `DoublePrecision` to `Decimal(4,2)`.

*/
-- AlterTable
ALTER TABLE "TimeFrame" ALTER COLUMN "date" SET DATA TYPE DATE,
ALTER COLUMN "hours" SET DATA TYPE DECIMAL(4,2);
