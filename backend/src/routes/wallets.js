const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const walletService = require('../services/walletService');
const { prisma } = require('../prisma/client');

const router = express.Router();

// Specific routes first (GET /me, POST /deposit, POST /withdraw, GET /transactions/me)
router.get('/me', authMiddleware, asyncHandler(async (req, res) => {
  const wallet = await walletService.getWallet(req.user.id);
  res.json(wallet);
}));

router.get('/transactions/me', authMiddleware, asyncHandler(async (req, res) => {
  const wallet = await prisma.wallet.findUnique({ where: { userId: req.user.id } });
  if (!wallet) {
    return res.status(404).json({ error: 'Wallet not found' });
  }

  const transactions = await prisma.transaction.findMany({
    where: { walletId: wallet.id },
    orderBy: { createdAt: 'desc' },
    take: 50,
  });

  res.json(transactions.map((t) => ({
    ...t,
    amount: t.amount.toString(),
  })));
}));

// Deposit endpoint
router.post('/deposit', authMiddleware, asyncHandler(async (req, res) => {
  const { amount, method } = req.body;

  if (!amount || amount < 100) {
    return res.status(400).json({ error: 'Minimum deposit is 100 TND' });
  }

  const result = await walletService.deposit(req.user.id, amount, method);
  res.json({
    message: 'Deposit successful',
    transaction: result.transaction,
    wallet: {
      balance: result.wallet.balance.toString(),
      pendingBalance: result.wallet.pendingBalance.toString(),
    },
  });
}));

// Withdraw endpoint
router.post('/withdraw', authMiddleware, asyncHandler(async (req, res) => {
  const { amount, method, bankData, mobileNumber } = req.body;

  if (!amount || amount < 100) {
    return res.status(400).json({ error: 'Minimum withdrawal is 100 TND' });
  }

  const result = await walletService.withdraw(req.user.id, amount, method, bankData, mobileNumber);
  res.json({
    message: 'Withdrawal request submitted',
    transaction: result.transaction,
    wallet: {
      balance: result.wallet.balance.toString(),
      pendingBalance: result.wallet.pendingBalance.toString(),
    },
  });
}));

// General/parameterized routes last
router.get('/', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const wallets = await prisma.wallet.findMany({
    include: { user: true },
    orderBy: { updatedAt: 'desc' },
  });

  const mapped = wallets.map((wallet) => ({
    ...wallet,
    balance: wallet.balance.toString(),
    pendingBalance: wallet.pendingBalance.toString(),
  }));

  res.json(mapped);
}));

router.post('/:id/freeze', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const wallet = await walletService.freezeWallet(req.params.id, req.user.id);
  res.json(wallet);
}));

router.post('/:id/unfreeze', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const wallet = await walletService.unfreezeWallet(req.params.id, req.user.id);
  res.json(wallet);
}));

module.exports = { walletRouter: router };
