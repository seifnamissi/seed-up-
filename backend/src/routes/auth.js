const express = require('express');
const { asyncHandler } = require('../utils/asyncHandler');
const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { verifyTotp } = require('../utils/totp');
const notificationService = require('../services/notificationService');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';
const ALLOWED_SELF_SERVICE_ROLES = new Set(['INVESTOR', 'PORTEUR']);

// Helper function to hash password
function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

// Helper function to generate JWT
function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, roles: user.roles },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizeSelfServiceRole(role) {
  const normalized = String(role || 'INVESTOR').trim().toUpperCase();
  return ALLOWED_SELF_SERVICE_ROLES.has(normalized) ? normalized : 'INVESTOR';
}

function mapUserPayload(user) {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'User',
    phone: user.phone,
    roles: user.roles.map((r) => r.role),
    kycStatus: user.kycProfile?.status || 'PENDING',
    balance: user.wallet?.balance?.toString() || '0',
    pendingBalance: user.wallet?.pendingBalance?.toString() || '0',
    accountStatus: user.accountStatus,
    twoFactorEnabled: !!user.twoFactorEnabled,
    createdAt: user.createdAt,
  };
}

// Register endpoint
router.post('/register', asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, role = 'INVESTOR' } = req.body;
  const normalizedEmail = normalizeEmail(email);
  const normalizedRole = normalizeSelfServiceRole(role);

  // Validate input
  if (!normalizedEmail || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }

  // Check if user already exists
  const existingUser = await prisma.user.findFirst({
    where: {
      email: {
        equals: normalizedEmail,
        mode: 'insensitive',
      },
    },
  });

  if (existingUser) {
    return res.status(409).json({ error: 'Email already registered' });
  }

  // Hash password
  const passwordHash = hashPassword(password);

  // Create user with all necessary data
  const user = await prisma.$transaction(async (tx) => {
    // Create user
    const newUser = await tx.user.create({
      data: {
        email: normalizedEmail,
        firstName: firstName || 'User',
        lastName: lastName || '',
        passwordHash,
        accountStatus: 'ACTIVE',
      },
    });

    // Assign role
    await tx.userRole.create({
      data: {
        userId: newUser.id,
        role: normalizedRole,
      },
    });

    // Create wallet
    await tx.wallet.create({
      data: {
        userId: newUser.id,
        balance: new Prisma.Decimal(0),
        pendingBalance: new Prisma.Decimal(0),
        currency: 'TND',
        isFrozen: false,
      },
    });

    // Create KYC profile
    await tx.kycProfile.create({
      data: {
        userId: newUser.id,
        status: 'PENDING',
      },
    });

    return newUser;
  });

  // Get full user data with roles
  const userWithRoles = await prisma.user.findUnique({
    where: { id: user.id },
    include: {
      roles: true,
      wallet: true,
      kycProfile: true,
    },
  });

  // Generate token
  const token = generateToken({
    id: user.id,
    email: user.email,
    roles: userWithRoles.roles.map((r) => r.role),
  });

  await notificationService.createNotification({
    userId: user.id,
    type: 'IN_APP',
    title: 'Bienvenue sur Seedup',
    message: 'Votre compte a ete cree avec succes. Completez votre profil pour commencer a investir.',
  });

  // Store token in localStorage on client side
  res.json({
    token,
    user: mapUserPayload(userWithRoles),
  });
}));

// Login endpoint
router.post('/login', asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = normalizeEmail(email);

  // Validate input
  if (!normalizedEmail || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  // Find user by email
  const user = await prisma.user.findFirst({
    where: {
      email: {
        equals: normalizedEmail,
        mode: 'insensitive',
      },
    },
    include: {
      roles: true,
      wallet: true,
      kycProfile: true,
    },
  });

  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  // Check account status
  if (user.accountStatus === 'SUSPENDED') {
    return res.status(403).json({ error: 'Account has been suspended' });
  }

  if (user.accountStatus === 'DELETED') {
    return res.status(403).json({ error: 'Account has been deleted' });
  }

  // Verify password
  const passwordHash = hashPassword(password);
  if (user.passwordHash !== passwordHash) {
    return res.status(401).json({ error: 'Invalid email or password' });
  }

  if (user.twoFactorEnabled && user.twoFactorSecret) {
    const twoFactorToken = jwt.sign(
      { purpose: '2fa-login', userId: user.id },
      JWT_SECRET,
      { expiresIn: '10m' }
    );

    return res.json({
      requiresTwoFactor: true,
      twoFactorToken,
    });
  }

  // Generate token
  const token = generateToken({
    id: user.id,
    email: user.email,
    roles: user.roles.map((r) => r.role),
  });

  res.json({
    token,
    user: mapUserPayload(user),
  });
}));

router.post('/2fa/verify-login', asyncHandler(async (req, res) => {
  const { twoFactorToken, code } = req.body;

  if (!twoFactorToken || !code) {
    return res.status(400).json({ error: 'twoFactorToken and code are required' });
  }

  let decoded;
  try {
    decoded = jwt.verify(twoFactorToken, JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Invalid or expired two-factor token' });
  }

  if (decoded.purpose !== '2fa-login' || !decoded.userId) {
    return res.status(401).json({ error: 'Invalid two-factor token' });
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.userId },
    include: {
      roles: true,
      wallet: true,
      kycProfile: true,
    },
  });

  if (!user || !user.twoFactorEnabled || !user.twoFactorSecret) {
    return res.status(401).json({ error: 'Two-factor authentication is not enabled for this account' });
  }

  if (user.accountStatus === 'SUSPENDED') {
    return res.status(403).json({ error: 'Account has been suspended' });
  }

  if (user.accountStatus === 'DELETED') {
    return res.status(403).json({ error: 'Account has been deleted' });
  }

  if (!verifyTotp(code, user.twoFactorSecret)) {
    return res.status(401).json({ error: 'Invalid authentication code' });
  }

  const token = generateToken({
    id: user.id,
    email: user.email,
    roles: user.roles.map((r) => r.role),
  });

  res.json({
    token,
    user: mapUserPayload(user),
  });
}));

// Logout endpoint
router.post('/logout', asyncHandler(async (req, res) => {
  // Token is invalidated on client side by removing from localStorage
  res.json({ message: 'Logged out successfully' });
}));

module.exports = { authRouter: router };
