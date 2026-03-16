/*
  Warnings:

  - A unique constraint covering the columns `[userId,projectId,date]` on the table `TimeFrame` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "TimeFrame_userId_date_idx";

-- CreateIndex
CREATE UNIQUE INDEX "TimeFrame_userId_projectId_date_key" ON "TimeFrame"("userId", "projectId", "date");
