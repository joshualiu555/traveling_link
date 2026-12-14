-- Old "skip" rows from the removed skip feature become removed stops,
-- so the route still connects the people before and after them.
UPDATE "Contribution"
SET "removed" = true, "hidden" = true, "text" = NULL, "photoUrl" = NULL, "name" = 'Someone'
WHERE "skipped" = true;

-- AlterTable
ALTER TABLE "Contribution" DROP COLUMN "skipped";
