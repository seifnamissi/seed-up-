DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'FinancialEntityType') THEN
    CREATE TYPE "FinancialEntityType" AS ENUM ('PERSONNE_PHYSIQUE', 'PERSONNE_MORALE');
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ProjectScoreVerdict') THEN
    CREATE TYPE "ProjectScoreVerdict" AS ENUM ('STRONG', 'EXCELLENT', 'GOOD', 'ACCEPTABLE', 'RISKY', 'VERY_RISKY', 'RED_FLAG');
  END IF;
END
$$;

-- Create ProjectScore table if it doesn't exist
CREATE TABLE IF NOT EXISTS "ProjectScore" (
  "id" UUID NOT NULL PRIMARY KEY,
  "projectId" UUID NOT NULL UNIQUE,
  "score" DECIMAL(5,2) NOT NULL,
  "solvencyScore" DECIMAL(12,4),
  "capacityScore" DECIMAL(12,4),
  "entity_type" "FinancialEntityType" NOT NULL DEFAULT 'PERSONNE_MORALE',
  "ca_n_1" DECIMAL(14,2),
  "ca_dernier_trimestre" DECIMAL(14,2),
  "dettes_contractees" DECIMAL(14,2),
  "fonds_propres_totaux" DECIMAL(14,2),
  "marge_brute" DECIMAL(7,4),
  "marge_nette" DECIMAL(7,4),
  "compte_client" DECIMAL(14,2),
  "stocks" DECIMAL(14,2),
  "dettes_fournisseurs" DECIMAL(14,2),
  "immobilisations_nettes" DECIMAL(14,2),
  "resultat_net" DECIMAL(14,2),
  "nb_salaries" INTEGER,
  "frais_personnel" DECIMAL(14,2),
  "total_bilan" DECIMAL(14,2),
  "tresorerie_nette" DECIMAL(14,2),
  "dettes_financieres" DECIMAL(14,2),
  "verdict" "ProjectScoreVerdict" NOT NULL,
  "logs" JSONB,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Add foreign key if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM information_schema.table_constraints
    WHERE constraint_name = 'ProjectScore_projectId_fkey'
      AND table_name = 'ProjectScore'
  ) THEN
    ALTER TABLE "ProjectScore"
      ADD CONSTRAINT "ProjectScore_projectId_fkey"
      FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END
$$;