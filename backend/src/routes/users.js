const express = require('express');
const crypto = require('crypto');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');
const { generateBase32Secret, verifyTotp, buildOtpAuthUrl } = require('../utils/totp');

const router = express.Router();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

const MAX_DECIMAL_14_2 = 999999999999.99;

function parseMoneyInput(value, fieldName) {
  if (value === undefined || value === null || value === '') return undefined;
  const num = Number(value);
  if (!Number.isFinite(num)) {
    const err = new Error(`${fieldName} is invalid`);
    err.statusCode = 400;
    throw err;
  }
  if (num < 0) {
    const err = new Error(`${fieldName} cannot be negative`);
    err.statusCode = 400;
    throw err;
  }
  if (num > MAX_DECIMAL_14_2) {
    const err = new Error(`${fieldName} is too large`);
    err.statusCode = 400;
    throw err;
  }
  return num;
}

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
    twoFactorEnabled: !!user.twoFactorEnabled,
    balance: user.wallet?.balance?.toString() || '0',
    pendingBalance: user.wallet?.pendingBalance?.toString() || '0',
    totalGains: '0',
    createdAt: user.createdAt,
  });
}));

// Update user profile
router.put('/me', authMiddleware, asyncHandler(async (req, res) => {
  const { firstName, lastName, phone } = req.body;
  
  const updatedUser = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      ...(firstName !== undefined && { firstName }),
      ...(lastName !== undefined && { lastName }),
      ...(phone !== undefined && { phone }),
    },
    include: { 
      roles: true, 
      kycProfile: true,
      wallet: true,
    },
  });

  res.json({
    id: updatedUser.id,
    email: updatedUser.email,
    firstName: updatedUser.firstName,
    lastName: updatedUser.lastName,
    name: `${updatedUser.firstName || ''} ${updatedUser.lastName || ''}`.trim() || 'User',
    phone: updatedUser.phone,
    avatar: updatedUser.avatar,
    accountStatus: updatedUser.accountStatus,
    roles: updatedUser.roles.map((r) => r.role),
    kycStatus: updatedUser.kycProfile?.status || 'PENDING',
    twoFactorEnabled: !!updatedUser.twoFactorEnabled,
    balance: updatedUser.wallet?.balance?.toString() || '0',
    pendingBalance: updatedUser.wallet?.pendingBalance?.toString() || '0',
    totalGains: '0',
    createdAt: updatedUser.createdAt,
  });
}));

router.post('/me/2fa/setup', authMiddleware, asyncHandler(async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const secret = generateBase32Secret();
  const appName = process.env.TOTP_APP_NAME || 'SeedUp';
  const otpauthUrl = buildOtpAuthUrl({ appName, email: user.email, secret });

  await prisma.user.update({
    where: { id: req.user.id },
    data: { twoFactorTempSecret: secret },
  });

  res.json({
    secret,
    otpauthUrl,
    message: 'Scan this secret in your authenticator app then confirm with code',
  });
}));

router.post('/me/2fa/enable', authMiddleware, asyncHandler(async (req, res) => {
  const { code } = req.body;
  if (!code) return res.status(400).json({ error: 'Authentication code is required' });

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (!user.twoFactorTempSecret) return res.status(400).json({ error: 'Run setup before enabling two-factor authentication' });

  const isValid = verifyTotp(code, user.twoFactorTempSecret);
  if (!isValid) return res.status(401).json({ error: 'Invalid authentication code' });

  await prisma.user.update({
    where: { id: req.user.id },
    data: {
      twoFactorEnabled: true,
      twoFactorSecret: user.twoFactorTempSecret,
      twoFactorTempSecret: null,
    },
  });

  res.json({ message: 'Two-factor authentication enabled successfully' });
}));

router.post('/me/2fa/disable', authMiddleware, asyncHandler(async (req, res) => {
  const { currentPassword, code } = req.body;
  if (!currentPassword || !code) {
    return res.status(400).json({ error: 'Current password and authentication code are required' });
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: 'User not found' });
  if (!user.twoFactorEnabled || !user.twoFactorSecret) {
    return res.status(400).json({ error: 'Two-factor authentication is not enabled' });
  }

  const currentPasswordHash = hashPassword(currentPassword);
  if (currentPasswordHash !== user.passwordHash) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  const isValid = verifyTotp(code, user.twoFactorSecret);
  if (!isValid) return res.status(401).json({ error: 'Invalid authentication code' });

  await prisma.user.update({
    where: { id: req.user.id },
    data: {
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorTempSecret: null,
    },
  });

  res.json({ message: 'Two-factor authentication disabled successfully' });
}));

// Change current user password
router.put('/me/password', authMiddleware, asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required' });
  }

  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters' });
  }

  const user = await prisma.user.findUnique({ where: { id: req.user.id } });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const currentPasswordHash = hashPassword(currentPassword);
  if (user.passwordHash !== currentPasswordHash) {
    return res.status(401).json({ error: 'Current password is incorrect' });
  }

  const newPasswordHash = hashPassword(newPassword);
  if (newPasswordHash === user.passwordHash) {
    return res.status(400).json({ error: 'New password must be different from current password' });
  }

  await prisma.user.update({
    where: { id: req.user.id },
    data: { passwordHash: newPasswordHash },
  });

  res.json({ message: 'Password updated successfully' });
}));

router.get('/me/deletion-request', authMiddleware, asyncHandler(async (req, res) => {
  const latestRequest = await prisma.accountDeletionRequest.findFirst({
    where: { userId: req.user.id },
    orderBy: { requestedAt: 'desc' },
  });

  res.json(latestRequest);
}));

router.post('/me/deletion-request', authMiddleware, asyncHandler(async (req, res) => {
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
    include: { roles: true, wallet: true, kycProfile: true },
  });

  if (!user) return res.status(404).json({ error: 'User not found' });

  if (user.accountStatus === 'DELETED') {
    return res.status(400).json({ error: 'Account already deleted' });
  }

  const existingPending = await prisma.accountDeletionRequest.findFirst({
    where: { userId: req.user.id, status: 'PENDING' },
  });

  if (existingPending) {
    return res.status(409).json({ error: 'An account deletion request is already pending' });
  }

  const created = await prisma.accountDeletionRequest.create({
    data: {
      userId: req.user.id,
      reason: reason || null,
      status: 'PENDING',
      userSnapshot: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        accountStatus: user.accountStatus,
        roles: user.roles.map((r) => r.role),
        kycStatus: user.kycProfile?.status || 'PENDING',
        walletBalance: user.wallet?.balance?.toString() || '0',
        walletPendingBalance: user.wallet?.pendingBalance?.toString() || '0',
        createdAt: user.createdAt,
      },
    },
  });

  res.status(201).json(created);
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

router.patch('/:id/financials', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const balance = parseMoneyInput(req.body.balance, 'balance');
  const pendingBalance = parseMoneyInput(req.body.pendingBalance, 'pendingBalance');
  const isFrozen = req.body.isFrozen;
  const currency = req.body.currency;

  if (
    balance === undefined &&
    pendingBalance === undefined &&
    typeof isFrozen !== 'boolean' &&
    currency === undefined
  ) {
    return res.status(400).json({ error: 'No financial fields provided' });
  }

  const user = await prisma.user.findUnique({ where: { id: req.params.id } });
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }

  const existingWallet = await prisma.wallet.findUnique({ where: { userId: req.params.id } });

  const walletData = {
    ...(balance !== undefined && { balance: new Prisma.Decimal(balance) }),
    ...(pendingBalance !== undefined && { pendingBalance: new Prisma.Decimal(pendingBalance) }),
    ...(typeof isFrozen === 'boolean' && { isFrozen }),
    ...(currency !== undefined && { currency: String(currency).toUpperCase() }),
  };

  const wallet = existingWallet
    ? await prisma.wallet.update({
        where: { userId: req.params.id },
        data: walletData,
      })
    : await prisma.wallet.create({
        data: {
          userId: req.params.id,
          balance: walletData.balance || new Prisma.Decimal(0),
          pendingBalance: walletData.pendingBalance || new Prisma.Decimal(0),
          currency: walletData.currency || 'TND',
          isFrozen: typeof walletData.isFrozen === 'boolean' ? walletData.isFrozen : false,
        },
      });

  await prisma.adminActionLog.create({
    data: {
      adminId: req.user.id,
      actionType: 'OTHER',
      targetEntity: 'Wallet',
      targetId: wallet.id,
      details: {
        action: 'UPDATE_USER_FINANCIALS',
        userId: req.params.id,
        updatedFields: Object.keys(walletData),
      },
    },
  });

  return res.json({
    id: wallet.id,
    userId: wallet.userId,
    balance: Number(wallet.balance),
    pendingBalance: Number(wallet.pendingBalance),
    currency: wallet.currency,
    isFrozen: wallet.isFrozen,
  });
}));

// Update user preferences
router.put('/me/preferences', authMiddleware, asyncHandler(async (req, res) => {
  const { darkMode, pushNotifications, emailNotifications, smsNotifications, biometricAuth } = req.body;
  
  const updatedUser = await prisma.user.update({
    where: { id: req.user.id },
    data: {
      preferences: {
        darkMode: darkMode ?? false,
        pushNotifications: pushNotifications ?? true,
        emailNotifications: emailNotifications ?? true,
        smsNotifications: smsNotifications ?? false,
        biometricAuth: biometricAuth ?? false,
      },
    },
  });
  
  res.json({ message: 'Preferences updated successfully', preferences: updatedUser.preferences });
}));

// Delete user account
router.delete('/me', authMiddleware, asyncHandler(async (req, res) => {
  // Soft delete by updating account status
  await prisma.user.update({
    where: { id: req.user.id },
    data: { 
      accountStatus: 'DELETED',
      deletedAt: new Date(),
    },
  });
  
  res.json({ message: 'Account deleted successfully' });
}));

module.exports = { usersRouter: router };