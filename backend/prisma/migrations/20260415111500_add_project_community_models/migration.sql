-- CreateTable
CREATE TABLE "ProjectReward" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "minimumAmount" DECIMAL(14,2) NOT NULL,
    "stock" INTEGER,
    "claimedCount" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectReward_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectComment" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "authorId" UUID NOT NULL,
    "content" TEXT NOT NULL,
    "parentCommentId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ProjectComment_pkey" PRIMARY KEY ("id")
);

-- AlterTable
ALTER TABLE "Investment"
ADD COLUMN IF NOT EXISTS "rewardId" UUID;

-- CreateIndex
CREATE INDEX "ProjectReward_projectId_idx" ON "ProjectReward"("projectId");
CREATE INDEX "ProjectReward_projectId_minimumAmount_idx" ON "ProjectReward"("projectId", "minimumAmount");
CREATE INDEX "ProjectComment_projectId_createdAt_idx" ON "ProjectComment"("projectId", "createdAt");
CREATE INDEX "ProjectComment_authorId_idx" ON "ProjectComment"("authorId");
CREATE INDEX "ProjectComment_parentCommentId_idx" ON "ProjectComment"("parentCommentId");

-- AddForeignKey
ALTER TABLE "ProjectReward"
ADD CONSTRAINT "ProjectReward_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectComment"
ADD CONSTRAINT "ProjectComment_projectId_fkey"
FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectComment"
ADD CONSTRAINT "ProjectComment_authorId_fkey"
FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ProjectComment"
ADD CONSTRAINT "ProjectComment_parentCommentId_fkey"
FOREIGN KEY ("parentCommentId") REFERENCES "ProjectComment"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Investment"
ADD CONSTRAINT "Investment_rewardId_fkey"
FOREIGN KEY ("rewardId") REFERENCES "ProjectReward"("id") ON DELETE SET NULL ON UPDATE CASCADE;
