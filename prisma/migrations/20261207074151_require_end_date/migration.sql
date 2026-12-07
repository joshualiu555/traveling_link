/*
  Warnings:

  - Made the column `endsAt` on table `Journey` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "Journey" ALTER COLUMN "endsAt" SET NOT NULL;
