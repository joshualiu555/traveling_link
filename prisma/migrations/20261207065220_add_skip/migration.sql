-- AlterTable
ALTER TABLE "Contribution" ADD COLUMN     "skipped" BOOLEAN NOT NULL DEFAULT false,
ALTER COLUMN "text" DROP NOT NULL;
