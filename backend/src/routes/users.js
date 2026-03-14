const express = require('express');
const crypto = require('crypto');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const { prisma } = require('../prisma/client');
const { generateBase32Secret, verifyTotp, buildOtpAuthUrl } = require('../utils/totp');

const router = express.Router();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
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