const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const { prisma } = require('../prisma/client');

const router = express.Router();

// Get current user profile
router.get('/me', authMiddleware, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { 
      roles: true, 
      kycProfile: true,
      wallet: true,
    },
  });
  if (!user) return res.status(404).json({ error: 'User not found' });

  res.json({
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User',
    phone: user.phone,
    avatar: user.avatar,
    accountStatus: user.accountStatus,
    roles: user.roles.map((r) => r.role),
    kycStatus: user.kycProfile?.status || 'PENDING',
    balance: user.wallet?.balance?.toString() || '0',
    pendingBalance: user.wallet?.pendingBalance?.toString() || '0',
    totalGains: '0',
    createdAt: user.createdAt,
  });
}));

router.get('/', authMiddleware, requireRoles('ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const page = Number(req.query.page || 1);
  const limit = Number(req.query.limit || 20);
  const skip = (page - 1) * limit;

  const users = await prisma.user.findMany({
    include: {
      roles: true,
      kycProfile: true,
    },
    orderBy: { createdAt: 'desc' },
    skip,
    take: limit,
  });

  const mapped = users.map((user) => ({
    ...user,
    roles: user.roles.map((r) => r.role),
    kycStatus: user.kycProfile?.status || 'PENDING',
  }));

  res.json(mapped);
}));

router.get('/:id', authMiddleware, requireRoles('ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.params.id },
    include: { roles: true, kycProfile: true },
  });
  if (!user) return res.status(404).json({ error: 'Not found' });

  res.json({
    ...user,
    roles: user.roles.map((r) => r.role),
    kycStatus: user.kycProfile?.status || 'PENDING',
  });
}));

router.post('/:id/suspend', authMiddleware, requireRoles('ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { accountStatus: 'SUSPENDED' },
  });
  res.json(user);
}));

router.post('/:id/activate', authMiddleware, requireRoles('ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const user = await prisma.user.update({
    where: { id: req.params.id },
    data: { accountStatus: 'ACTIVE' },
  });
  res.json(user);
}));

module.exports = { usersRouter: router };