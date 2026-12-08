-- CreateEnum
CREATE TYPE "ChallengePurpose" AS ENUM ('EMAIL_VERIFICATION', 'TWO_FACTOR_OTP', 'PASSWORD_RESET');

-- DropIndex
DROP INDEX "TwoFactorChallenge_userId_expiresAt_idx";

-- AlterTable
ALTER TABLE "TwoFactorChallenge" ADD COLUMN     "purpose" "ChallengePurpose" NOT NULL DEFAULT 'EMAIL_VERIFICATION';

-- CreateIndex
CREATE INDEX "TwoFactorChallenge_userId_purpose_expiresAt_idx" ON "TwoFactorChallenge"("userId", "purpose", "expiresAt");
