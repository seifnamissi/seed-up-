const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');

async function getWallet(userId) {
  return prisma.wallet.findUnique({ where: { userId } });
}

async function freezeWallet(walletId, adminId) {
  const wallet = await prisma.wallet.update({
    where: { id: walletId },
    data: { isFrozen: true },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'FREEZE_WALLET',
      targetEntity: 'Wallet',
      targetId: walletId,
      details: { isFrozen: true },
    },
  });

  return wallet;
}

async function unfreezeWallet(walletId, adminId) {
  const wallet = await prisma.wallet.update({
    where: { id: walletId },
    data: { isFrozen: false },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'UNFREEZE_WALLET',
      targetEntity: 'Wallet',
      targetId: walletId,
      details: { isFrozen: false },
    },
  });

  return wallet;
}

async function recordTransaction(walletId, input) {
  return prisma.transaction.create({
    data: {
      walletId,
      type: input.type,
      amount: new Prisma.Decimal(input.amount),
      status: input.status,
      reference: input.reference || null,
      metadata: input.metadata || undefined,
    },
  });
}

module.exports = {
  getWallet,
  freezeWallet,
  unfreezeWallet,
  recordTransaction,
};
