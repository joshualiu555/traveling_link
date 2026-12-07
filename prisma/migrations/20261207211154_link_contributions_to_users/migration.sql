/*
  Warnings:

  - A unique constraint covering the columns `[journeyId,userId]` on the table `Contribution` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "Contribution" ADD COLUMN     "userId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Contribution_journeyId_userId_key" ON "Contribution"("journeyId", "userId");
