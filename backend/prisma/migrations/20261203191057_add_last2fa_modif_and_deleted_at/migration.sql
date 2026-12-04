-- AlterTable
ALTER TABLE "User" ADD COLUMN     "deletedAt" TIMESTAMPTZ(6),
ADD COLUMN     "last2FAChangedAt" TIMESTAMPTZ(6);
