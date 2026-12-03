-- CreateEnum
CREATE TYPE "ProductType" AS ENUM ('ALIMENTAIRE', 'EQUIPEMENT', 'AUTRE');

-- CreateEnum
CREATE TYPE "ProductTrend" AS ENUM ('UP', 'DOWN', 'FLAT');

-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "purchases_count" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "reference_stock" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "trend" "ProductTrend" NOT NULL DEFAULT 'FLAT',
ADD COLUMN     "type" "ProductType" NOT NULL DEFAULT 'AUTRE',
ADD COLUMN     "views_count" INTEGER NOT NULL DEFAULT 0;
