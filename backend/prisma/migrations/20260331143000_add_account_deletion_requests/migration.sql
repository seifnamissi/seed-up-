DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'AccountStatus' AND e.enumlabel = 'DELETED'
  ) THEN
    ALTER TYPE "AccountStatus" ADD VALUE 'DELETED';
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'AdminActionType' AND e.enumlabel = 'ACCOUNT_DELETE_APPROVE'
  ) THEN
    ALTER TYPE "AdminActionType" ADD VALUE 'ACCOUNT_DELETE_APPROVE';
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'AdminActionType' AND e.enumlabel = 'ACCOUNT_DELETE_REJECT'
  ) THEN
    ALTER TYPE "AdminActionType" ADD VALUE 'ACCOUNT_DELETE_REJECT';
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'AccountDeletionRequestStatus') THEN
    CREATE TYPE "AccountDeletionRequestStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS "AccountDeletionRequest" (
  "id" UUID NOT NULL,
  "userId" UUID NOT NULL,
  "status" "AccountDeletionRequestStatus" NOT NULL DEFAULT 'PENDING',
  "reason" TEXT,
  "requestedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "processedAt" TIMESTAMP(3),
  "processedBy" UUID,
  "adminComment" TEXT,
  "userSnapshot" JSONB,
  CONSTRAINT "AccountDeletionRequest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "AccountDeletionRequest_userId_idx" ON "AccountDeletionRequest"("userId");
CREATE INDEX IF NOT EXISTS "AccountDeletionRequest_status_idx" ON "AccountDeletionRequest"("status");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'AccountDeletionRequest_userId_fkey'
      AND table_name = 'AccountDeletionRequest'
  ) THEN
    ALTER TABLE "AccountDeletionRequest"
      ADD CONSTRAINT "AccountDeletionRequest_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
  END IF;
END
$$;
