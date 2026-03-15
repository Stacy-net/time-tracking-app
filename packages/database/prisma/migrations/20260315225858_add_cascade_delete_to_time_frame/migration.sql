-- DropForeignKey
ALTER TABLE "TimeFrame" DROP CONSTRAINT "TimeFrame_projectId_fkey";

-- DropForeignKey
ALTER TABLE "TimeFrame" DROP CONSTRAINT "TimeFrame_userId_fkey";

-- AddForeignKey
ALTER TABLE "TimeFrame" ADD CONSTRAINT "TimeFrame_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeFrame" ADD CONSTRAINT "TimeFrame_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
