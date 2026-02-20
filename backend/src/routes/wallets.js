const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const walletService = require('../services/walletService');
const { prisma } = require('../prisma/client');

const router = express.Router();

router.get('/me', authMiddleware, asyncHandler(async (req, res) => {
  const wallet = await walletService.getWallet(req.user.id);
  res.json(wallet);
}));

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
