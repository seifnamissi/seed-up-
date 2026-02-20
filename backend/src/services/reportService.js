const { prisma } = require('../prisma/client');

async function getAdminSummary() {
  const [userCounts, projectCounts, investmentCounts, pendingKyc] = await Promise.all([
    prisma.user.groupBy({ by: ['accountStatus'], _count: { _all: true } }),
    prisma.project.groupBy({ by: ['status'], _count: { _all: true } }),
    prisma.investment.count({ where: { status: 'ACTIVE' } }),
    prisma.kycProfile.count({ where: { status: 'PENDING' } }),
  ]);

  const totalFundsCollected = await prisma.project.aggregate({
    _sum: { amountCollected: true },
  });

  return {
    usersByStatus: userCounts,
    projectsByStatus: projectCounts,
    activeInvestments: investmentCounts,
    pendingKyc,
    totalFundsCollected: totalFundsCollected._sum.amountCollected || 0,
  };
}

module.exports = {
  getAdminSummary,
};
