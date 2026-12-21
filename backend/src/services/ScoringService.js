const { Prisma } = require('@prisma/client');
const { prisma } = require('../prisma/client');
const scoringRules = require('../config/scoringRules');

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const toNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const safeDivide = (numerator, denominator) => {
  const num = toNumber(numerator, 0);
  const den = toNumber(denominator, 0);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
  return num / den;
};

const mapRequiredDoc = (docType) => {
  // Map business labels to existing enum values in ProjectDocumentType.
  if (docType === 'BILAN') return 'FINANCIALS';
  if (docType === 'CIN') return 'OTHER';
  return docType;
};

const calcFinancialScore = ({
  solvencyRatio,
  capacityRatio,
  profitabilityRatio,
  salaryWeight,
  liquidityIndex,
  hasNoFinancialDebt,
}) => {
  const normalizedSolvency = solvencyRatio === null
    ? 0
    : clamp((solvencyRatio / scoringRules.MIN_SOLVENCY_RATIO) * 100, 0, 100);
  const normalizedCapacity = capacityRatio === null
    ? 0
    : clamp((capacityRatio / scoringRules.CAPACITY_FULL_SCORE_RATIO) * 100, 0, 100);
  const normalizedProfitability = profitabilityRatio === null
    ? 0
    : clamp(((profitabilityRatio + 0.1) / 0.25) * 100, 0, 100);
  const normalizedSalary = salaryWeight === null
    ? 50
    : clamp(100 - (salaryWeight / scoringRules.MAX_SALARY_WEIGHT) * 100, 0, 100);
  const normalizedLiquidity = hasNoFinancialDebt
    ? 100
    : liquidityIndex === null
    ? 60
    : clamp((liquidityIndex / scoringRules.LIQUIDITY_FULL_SCORE_INDEX) * 100, 0, 100);

  return (
    normalizedSolvency * 0.25 +
    normalizedCapacity * 0.2 +
    normalizedProfitability * 0.25 +
    normalizedSalary * 0.15 +
    normalizedLiquidity * 0.15
  );
};

const calcProjectScore = (requiredDocs, projectDocuments) => {
  if (!Array.isArray(requiredDocs) || requiredDocs.length === 0) return 100;

  const uploadedTypes = new Set((projectDocuments || []).map((doc) => doc.type));
  const mappedRequired = requiredDocs.map(mapRequiredDoc);
  const matchedCount = mappedRequired.filter((docType) => uploadedTypes.has(docType)).length;

  return (matchedCount / mappedRequired.length) * 100;
};

const calcGreenImpactScore = (project) => {
  const category = String(project?.category || '').toLowerCase();
  if (category.includes('energie') || category.includes('green') || category.includes('agriculture')) {
    return scoringRules.GREEN_IMPACT_SCORE.preferred;
  }
  return scoringRules.GREEN_IMPACT_SCORE.standard;
};

async function runScoring(projectId, financialData, options = {}) {
  const { persist = true } = options;

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { documents: true },
  });

  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const requestedAmount = toNumber(project.fundingTarget.toString(), 0);
  const input = {
    entityType: String(financialData?.entityType || 'PERSONNE_MORALE'),
    ca_n_1: toNumber(financialData?.ca_n_1, 0),
    ca_dernier_trimestre: toNumber(financialData?.ca_dernier_trimestre, 0),
    dettes_contractees: toNumber(financialData?.dettes_contractees, 0),
    fonds_propres_totaux: toNumber(financialData?.fonds_propres_totaux, 0),
    marge_brute: toNumber(financialData?.marge_brute, 0),
    marge_nette: toNumber(financialData?.marge_nette, 0),
    compte_client: toNumber(financialData?.compte_client, 0),
    stocks: toNumber(financialData?.stocks, 0),
    dettes_fournisseurs: toNumber(financialData?.dettes_fournisseurs, 0),
    immobilisations_nettes: toNumber(financialData?.immobilisations_nettes, 0),
    resultat_net: toNumber(financialData?.resultat_net, 0),
    nb_salaries: Math.max(0, Math.trunc(toNumber(financialData?.nb_salaries, 0))),
    frais_personnel: toNumber(financialData?.frais_personnel, 0),
    total_bilan: toNumber(financialData?.total_bilan, 0),
    tresorerie_nette: toNumber(financialData?.tresorerie_nette, 0),
    dettes_financieres: toNumber(financialData?.dettes_financieres, 0),
  };

  const solvencyRatio = safeDivide(input.fonds_propres_totaux, input.dettes_contractees);
  const capacityRatio = safeDivide(input.ca_dernier_trimestre * 4, requestedAmount);
  const debtRatio = safeDivide(input.dettes_contractees + input.dettes_financieres, input.ca_n_1);
  const profitabilityRatio = safeDivide(input.resultat_net, input.ca_n_1);
  const salaryWeight = safeDivide(input.frais_personnel, input.ca_n_1);
  const bfr = (input.stocks + input.compte_client) - input.dettes_fournisseurs;
  const bfrRatio = safeDivide(bfr, input.ca_n_1);
  const liquidityIndex = safeDivide(input.tresorerie_nette, input.dettes_financieres);
  const hasNoFinancialDebt = input.dettes_financieres === 0;

  const missingDocs = scoringRules.REQUIRED_DOCS.filter((ruleDoc) => {
    const mapped = mapRequiredDoc(ruleDoc);
    return !(project.documents || []).some((doc) => doc.type === mapped);
  });

  const redFlags = [];
  if (solvencyRatio === null) redFlags.push('SOLVENCY_DIVISION_BY_ZERO');
  if (capacityRatio === null) redFlags.push('CAPACITY_DIVISION_BY_ZERO');
  if (solvencyRatio !== null && solvencyRatio < scoringRules.MIN_SOLVENCY_RATIO) redFlags.push('LOW_SOLVENCY_RATIO');
  if (debtRatio !== null && debtRatio > scoringRules.MAX_DEBT_RATIO) redFlags.push('HIGH_DEBT_RATIO');
  if (profitabilityRatio !== null && profitabilityRatio < 0) redFlags.push('NEGATIVE_PROFITABILITY');
  if (bfrRatio !== null && bfrRatio > scoringRules.MAX_BFR_RATIO) redFlags.push('HIGH_BFR');
  if (salaryWeight !== null && salaryWeight > scoringRules.MAX_SALARY_WEIGHT) redFlags.push('HIGH_SALARY_WEIGHT');
  if (liquidityIndex !== null && liquidityIndex < scoringRules.MIN_LIQUIDITY_INDEX) redFlags.push('LOW_LIQUIDITY_INDEX');
  if (missingDocs.length > 0) redFlags.push('MISSING_REQUIRED_DOCS');

  const financialScore = calcFinancialScore({
    solvencyRatio,
    capacityRatio,
    profitabilityRatio,
    salaryWeight,
    liquidityIndex,
    hasNoFinancialDebt,
  });
  const projectScore = calcProjectScore(scoringRules.REQUIRED_DOCS, project.documents);
  const greenImpactScore = calcGreenImpactScore(project);

  let malus = 0;
  if (profitabilityRatio !== null && profitabilityRatio < 0) malus += 20;
  if (bfrRatio !== null && bfrRatio > scoringRules.MAX_BFR_RATIO) malus += 15;
  if (salaryWeight !== null && salaryWeight > scoringRules.MAX_SALARY_WEIGHT) malus += 8;
  if (liquidityIndex !== null && liquidityIndex < scoringRules.MIN_LIQUIDITY_INDEX) malus += 10;

  const weightedScoreBeforeMalus = clamp(
    financialScore * scoringRules.WEIGHTS.financial +
      projectScore * scoringRules.WEIGHTS.project +
      greenImpactScore * scoringRules.WEIGHTS.greenImpact,
    0,
    100
  );
  const weightedScore = clamp(weightedScoreBeforeMalus - malus, 0, 100);

  let verdict = 'ELIGIBLE';
  if (
    missingDocs.length > 0 ||
    (solvencyRatio !== null && solvencyRatio < scoringRules.MIN_ELIMINATION_SOLVENCY_RATIO)
  ) {
    verdict = 'ELIMINATED';
  } else if (
    weightedScore < scoringRules.VERDICT_RISKY_MIN_SCORE ||
    malus >= scoringRules.VERDICT_RISKY_MIN_MALUS ||
    (solvencyRatio !== null && solvencyRatio < scoringRules.MIN_SOLVENCY_RATIO)
  ) {
    verdict = 'RISKY';
  }

  const result = {
    projectId,
    score: Number(weightedScore.toFixed(2)),
    solvencyScore: solvencyRatio === null ? null : Number(solvencyRatio.toFixed(4)),
    capacityScore: capacityRatio === null ? null : Number(capacityRatio.toFixed(4)),
    verdict,
    logs: {
      inputs: { ...input, montantDemande: requestedAmount },
      intermediate: {
        debtRatio,
        profitabilityRatio,
        salaryWeight,
        bfr,
        bfrRatio,
        liquidityIndex,
        financialScore,
        projectScore,
        greenImpactScore,
        malus,
        weightedScoreBeforeMalus,
      },
      redFlags,
      missingDocs,
      rulesSnapshot: scoringRules,
      evaluatedAt: new Date().toISOString(),
    },
  };

  if (persist) {
    const saved = await prisma.projectScore.upsert({
      where: { projectId },
      update: {
        score: new Prisma.Decimal(result.score),
        solvencyScore: result.solvencyScore === null ? null : new Prisma.Decimal(result.solvencyScore),
        capacityScore: result.capacityScore === null ? null : new Prisma.Decimal(result.capacityScore),
        entity_type: input.entityType === 'PERSONNE_PHYSIQUE' ? 'PERSONNE_PHYSIQUE' : 'PERSONNE_MORALE',
        ca_n_1: new Prisma.Decimal(input.ca_n_1),
        ca_dernier_trimestre: new Prisma.Decimal(input.ca_dernier_trimestre),
        dettes_contractees: new Prisma.Decimal(input.dettes_contractees),
        fonds_propres_totaux: new Prisma.Decimal(input.fonds_propres_totaux),
        marge_brute: new Prisma.Decimal(input.marge_brute),
        marge_nette: new Prisma.Decimal(input.marge_nette),
        compte_client: new Prisma.Decimal(input.compte_client),
        stocks: new Prisma.Decimal(input.stocks),
        dettes_fournisseurs: new Prisma.Decimal(input.dettes_fournisseurs),
        immobilisations_nettes: new Prisma.Decimal(input.immobilisations_nettes),
        resultat_net: new Prisma.Decimal(input.resultat_net),
        nb_salaries: input.nb_salaries,
        frais_personnel: new Prisma.Decimal(input.frais_personnel),
        total_bilan: new Prisma.Decimal(input.total_bilan),
        tresorerie_nette: new Prisma.Decimal(input.tresorerie_nette),
        dettes_financieres: new Prisma.Decimal(input.dettes_financieres),
        verdict: result.verdict,
        logs: result.logs,
      },
      create: {
        projectId,
        score: new Prisma.Decimal(result.score),
        solvencyScore: result.solvencyScore === null ? null : new Prisma.Decimal(result.solvencyScore),
        capacityScore: result.capacityScore === null ? null : new Prisma.Decimal(result.capacityScore),
        entity_type: input.entityType === 'PERSONNE_PHYSIQUE' ? 'PERSONNE_PHYSIQUE' : 'PERSONNE_MORALE',
        ca_n_1: new Prisma.Decimal(input.ca_n_1),
        ca_dernier_trimestre: new Prisma.Decimal(input.ca_dernier_trimestre),
        dettes_contractees: new Prisma.Decimal(input.dettes_contractees),
        fonds_propres_totaux: new Prisma.Decimal(input.fonds_propres_totaux),
        marge_brute: new Prisma.Decimal(input.marge_brute),
        marge_nette: new Prisma.Decimal(input.marge_nette),
        compte_client: new Prisma.Decimal(input.compte_client),
        stocks: new Prisma.Decimal(input.stocks),
        dettes_fournisseurs: new Prisma.Decimal(input.dettes_fournisseurs),
        immobilisations_nettes: new Prisma.Decimal(input.immobilisations_nettes),
        resultat_net: new Prisma.Decimal(input.resultat_net),
        nb_salaries: input.nb_salaries,
        frais_personnel: new Prisma.Decimal(input.frais_personnel),
        total_bilan: new Prisma.Decimal(input.total_bilan),
        tresorerie_nette: new Prisma.Decimal(input.tresorerie_nette),
        dettes_financieres: new Prisma.Decimal(input.dettes_financieres),
        verdict: result.verdict,
        logs: result.logs,
      },
    });

    return {
      ...result,
      id: saved.id,
      createdAt: saved.createdAt,
      updatedAt: saved.updatedAt,
    };
  }

  return result;
}

async function getProjectScoreById(projectId, requester) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const isAdmin = Array.isArray(requester?.roles)
    ? requester.roles.some((role) => String(role).startsWith('ADMIN'))
    : false;

  if (!isAdmin && project.porteurId !== requester?.id) {
    const err = new Error('Insufficient permissions');
    err.statusCode = 403;
    throw err;
  }

  const score = await prisma.projectScore.findUnique({ where: { projectId } });
  if (!score) return null;

  return {
    ...score,
    score: Number(score.score.toString()),
    solvencyScore: score.solvencyScore ? Number(score.solvencyScore.toString()) : null,
    capacityScore: score.capacityScore ? Number(score.capacityScore.toString()) : null,
    ca_n_1: score.ca_n_1 ? Number(score.ca_n_1.toString()) : null,
    ca_dernier_trimestre: score.ca_dernier_trimestre ? Number(score.ca_dernier_trimestre.toString()) : null,
    dettes_contractees: score.dettes_contractees ? Number(score.dettes_contractees.toString()) : null,
    fonds_propres_totaux: score.fonds_propres_totaux ? Number(score.fonds_propres_totaux.toString()) : null,
    marge_brute: score.marge_brute ? Number(score.marge_brute.toString()) : null,
    marge_nette: score.marge_nette ? Number(score.marge_nette.toString()) : null,
    compte_client: score.compte_client ? Number(score.compte_client.toString()) : null,
    stocks: score.stocks ? Number(score.stocks.toString()) : null,
    dettes_fournisseurs: score.dettes_fournisseurs ? Number(score.dettes_fournisseurs.toString()) : null,
    immobilisations_nettes: score.immobilisations_nettes ? Number(score.immobilisations_nettes.toString()) : null,
    resultat_net: score.resultat_net ? Number(score.resultat_net.toString()) : null,
    frais_personnel: score.frais_personnel ? Number(score.frais_personnel.toString()) : null,
    total_bilan: score.total_bilan ? Number(score.total_bilan.toString()) : null,
    tresorerie_nette: score.tresorerie_nette ? Number(score.tresorerie_nette.toString()) : null,
    dettes_financieres: score.dettes_financieres ? Number(score.dettes_financieres.toString()) : null,
  };
}

module.exports = {
  runScoring,
  getProjectScoreById,
};
