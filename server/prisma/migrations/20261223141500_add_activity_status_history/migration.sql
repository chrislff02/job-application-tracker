-- AlterTable
ALTER TABLE "ApplicationActivity" ADD COLUMN     "fromStatus" "ApplicationStatus",
ADD COLUMN     "toStatus" "ApplicationStatus";

-- Backfill existing status changes from their descriptions, which have
-- the form "Status changed from APPLIED to INTERVIEW"
UPDATE "ApplicationActivity"
SET "fromStatus" = split_part("description", ' ', 4)::"ApplicationStatus",
    "toStatus" = split_part("description", ' ', 6)::"ApplicationStatus"
WHERE "type" = 'STATUS_CHANGED'
  AND "description" ~ '^Status changed from (SAVED|APPLIED|ASSESSMENT|PHONE_SCREEN|INTERVIEW|FINAL_INTERVIEW|OFFER|REJECTED|WITHDRAWN) to (SAVED|APPLIED|ASSESSMENT|PHONE_SCREEN|INTERVIEW|FINAL_INTERVIEW|OFFER|REJECTED|WITHDRAWN)$';
