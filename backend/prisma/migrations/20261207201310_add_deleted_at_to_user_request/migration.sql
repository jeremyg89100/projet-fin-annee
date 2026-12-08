-- DropIndex
DROP INDEX "userRequest_created_at_idx";

-- AlterTable
ALTER TABLE "userRequest" ADD COLUMN     "deletedAt" TIMESTAMPTZ(6);

-- CreateIndex
CREATE INDEX "userRequest_deletedAt_created_at_idx" ON "userRequest"("deletedAt", "created_at");
