/*
  Warnings:

  - A unique constraint covering the columns `[token]` on the table `Contribution` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `token` to the `Contribution` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Contribution" ADD COLUMN     "parentId" TEXT,
ADD COLUMN     "token" TEXT NOT NULL;

-- CreateIndex
CREATE UNIQUE INDEX "Contribution_token_key" ON "Contribution"("token");

-- AddForeignKey
ALTER TABLE "Contribution" ADD CONSTRAINT "Contribution_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "Contribution"("id") ON DELETE SET NULL ON UPDATE CASCADE;
