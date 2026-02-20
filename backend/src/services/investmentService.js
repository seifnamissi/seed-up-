const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');

const MAX_PER_INVESTOR = new Prisma.Decimal(10000);
const MAX_PER_PROJECT = new Prisma.Decimal(2000000);

async function createInvestment({ investorId, projectId, amount, paymentIntentId }) {
  const amountDecimal = new Prisma.Decimal(amount);

  return prisma.$transaction(async (tx) => {
    const project = await tx.project.findUnique({ where: { id: projectId } });
    if (!project) {
      const err = new Error('Project not found');
      err.statusCode = 404;
      throw err;
    }

    if (project.status !== 'ACTIVE') {
      const err = new Error('Project is not active');
      err.statusCode = 400;
      throw err;
    }

    if (amountDecimal.lt(project.minimumInvestment)) {
      const err = new Error('Amount below minimum investment');
      err.statusCode = 400;
      throw err;
    }

    const investorTotal = await tx.investment.aggregate({
      where: { investorId, projectId, status: { in: ['ACTIVE', 'PENDING'] } },
      _sum: { amount: true },
    });

    const projectTotal = await tx.investment.aggregate({
      where: { projectId, status: { in: ['ACTIVE', 'PENDING'] } },
      _sum: { amount: true },
    });

    const investorSum = new Prisma.Decimal(investorTotal._sum.amount || 0);
    const projectSum = new Prisma.Decimal(projectTotal._sum.amount || 0);

    if (investorSum.add(amountDecimal).gt(MAX_PER_INVESTOR)) {
      const err = new Error('Investor limit exceeded');
      err.statusCode = 400;
      throw err;
    }

    if (projectSum.add(amountDecimal).gt(MAX_PER_PROJECT)) {
      const err = new Error('Project max funding exceeded');
      err.statusCode = 400;
      throw err;
    }

    return tx.investment.create({
      data: {
        investorId,
        projectId,
        amount: amountDecimal,
        expectedReturn: null,
        status: 'PENDING',
        paymentIntentId,
      },
    });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable });
}

async function confirmInvestmentByPaymentIntent(paymentIntentId) {
  return prisma.$transaction(async (tx) => {
    const investment = await tx.investment.findFirst({ where: { paymentIntentId } });
    if (!investment) return null;
    if (investment.status === 'ACTIVE') return investment;

    const updated = await tx.investment.update({
      where: { id: investment.id },
      data: { status: 'ACTIVE' },
    });

    await tx.project.update({
      where: { id: investment.projectId },
      data: { amountCollected: { increment: investment.amount } },
    });

    return updated;
  });
}

async function markInvestmentFailed(paymentIntentId) {
  const investment = await prisma.investment.findFirst({ where: { paymentIntentId } });
  if (!investment) return null;

  return prisma.investment.update({
    where: { id: investment.id },
    data: { status: 'CANCELLED' },
  });
}

async function listInvestments(user) {
  if (user?.roles?.some((r) => r.startsWith('ADMIN'))) {
    const investments = await prisma.investment.findMany({
      include: { investor: true, project: true },
      orderBy: { createdAt: 'desc' },
    });

    return investments.map((inv) => ({
      ...inv,
      amount: parseFloat(inv.amount.toString()),
      expectedReturn: inv.expectedReturn ? parseFloat(inv.expectedReturn.toString()) : null,
    }));
  }

  const investments = await prisma.investment.findMany({
    where: { investorId: user.id },
    include: { investor: true, project: true },
    orderBy: { createdAt: 'desc' },
  });

  return investments.map((inv) => ({
    ...inv,
    amount: parseFloat(inv.amount.toString()),
    expectedReturn: inv.expectedReturn ? parseFloat(inv.expectedReturn.toString()) : null,
  }));
}

async function confirmInvestmentByAdmin(investmentId, adminId) {
  const investment = await prisma.investment.findUnique({ where: { id: investmentId } });
  if (!investment) return null;
  if (investment.status === 'ACTIVE') return investment;

  const updated = await prisma.$transaction(async (tx) => {
    const inv = await tx.investment.update({
      where: { id: investmentId },
      data: { status: 'ACTIVE' },
    });

    await tx.project.update({
      where: { id: inv.projectId },
      data: { amountCollected: { increment: inv.amount } },
    });

    return inv;
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'INVESTMENT_CONFIRM',
      targetEntity: 'Investment',
      targetId: investmentId,
      details: { previousStatus: investment.status, newStatus: 'ACTIVE' },
    },
  });

  return updated;
}

module.exports = {
  createInvestment,
  confirmInvestmentByPaymentIntent,
  markInvestmentFailed,
  listInvestments,
  confirmInvestmentByAdmin,
};
