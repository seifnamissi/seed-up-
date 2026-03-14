const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');

async function getWallet(userId) {
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) return null;
  
  return {
    ...wallet,
    balance: wallet.balance.toString(),
    pendingBalance: wallet.pendingBalance.toString(),
  };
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

async function deposit(userId, amount, method, metadata = {}) {
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) throw new Error('Wallet not found');

  return prisma.$transaction(async (tx) => {
    // Create transaction record
    const transaction = await tx.transaction.create({
      data: {
        walletId: wallet.id,
        type: 'DEPOSIT',
        amount: new Prisma.Decimal(amount),
        status: 'SUCCESS',
        reference: `DEP-${Date.now()}`,
      },
    });

    // Update wallet balance
    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: {
        balance: {
          increment: new Prisma.Decimal(amount),
        },
      },
    });

    return {
      transaction,
      wallet: updatedWallet,
    };
  });
}

async function withdraw(userId, amount, method, bankData = {}, mobileNumber = '') {
  const wallet = await prisma.wallet.findUnique({ where: { userId } });
  if (!wallet) throw new Error('Wallet not found');

  if (new Prisma.Decimal(amount).greaterThan(wallet.balance)) {
    throw new Error('Insufficient balance');
  }

  return prisma.$transaction(async (tx) => {
    // Create transaction record
    const transaction = await tx.transaction.create({
      data: {
        walletId: wallet.id,
        type: 'WITHDRAWAL',
        amount: new Prisma.Decimal(amount),
        status: 'PENDING', // Pending approval
        reference: `WTH-${Date.now()}`,
      },
    });

    // Deduct from balance
    const updatedWallet = await tx.wallet.update({
      where: { id: wallet.id },
      data: {
        balance: {
          decrement: new Prisma.Decimal(amount),
        },
      },
    });

    return {
      transaction,
      wallet: updatedWallet,
    };
  });
}

module.exports = {
  getWallet,
  freezeWallet,
  unfreezeWallet,
  recordTransaction,
  deposit,
  withdraw,
};
