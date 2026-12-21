/*
  Warnings:

  - The values [STRONG,EXCELLENT,GOOD,ACCEPTABLE,VERY_RISKY,RED_FLAG] on the enum `ProjectScoreVerdict` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ProjectScoreVerdict_new" AS ENUM ('ELIMINATED', 'RISKY', 'ELIGIBLE');
ALTER TABLE "ProjectScore" ALTER COLUMN "verdict" TYPE "ProjectScoreVerdict_new" USING ("verdict"::text::"ProjectScoreVerdict_new");
ALTER TYPE "ProjectScoreVerdict" RENAME TO "ProjectScoreVerdict_old";
ALTER TYPE "ProjectScoreVerdict_new" RENAME TO "ProjectScoreVerdict";
DROP TYPE "ProjectScoreVerdict_old";
COMMIT;

-- DropIndex
DROP INDEX "AccountDeletionRequest_status_idx";

-- DropIndex
DROP INDEX "AccountDeletionRequest_userId_idx";

-- AlterTable
ALTER TABLE "ProjectComment" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "ProjectReward" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- AlterTable
ALTER TABLE "ProjectScore" ALTER COLUMN "updatedAt" DROP DEFAULT;
