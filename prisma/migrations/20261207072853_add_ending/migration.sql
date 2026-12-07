-- AlterTable
ALTER TABLE "Journey" ADD COLUMN     "endsAt" TIMESTAMP(3),
ADD COLUMN     "maxHops" INTEGER,
ALTER COLUMN "prompt" DROP DEFAULT;
