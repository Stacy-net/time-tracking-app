-- CreateTable
CREATE TABLE "TimeFrame" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "hours" DOUBLE PRECISION NOT NULL,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TimeFrame_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "TimeFrame_userId_date_idx" ON "TimeFrame"("userId", "date");

-- AddForeignKey
ALTER TABLE "TimeFrame" ADD CONSTRAINT "TimeFrame_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TimeFrame" ADD CONSTRAINT "TimeFrame_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
