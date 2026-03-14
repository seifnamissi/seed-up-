-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "isSpecial" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "maxRate" DECIMAL(5,2),
ADD COLUMN     "minRate" DECIMAL(5,2);

-- CreateTable
CREATE TABLE "ProjectRateBid" (
    "id" UUID NOT NULL,
    "projectId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "rate" DECIMAL(5,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectRateBid_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProjectRateBid_projectId_userId_key" ON "ProjectRateBid"("projectId", "userId");

-- AddForeignKey
ALTER TABLE "ProjectRateBid" ADD CONSTRAINT "ProjectRateBid_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectRateBid" ADD CONSTRAINT "ProjectRateBid_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
