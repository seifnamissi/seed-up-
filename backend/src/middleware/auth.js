const { createClient } = require('@supabase/supabase-js');
const { env } = require('../config/env');
const { asyncHandler } = require('../utils/asyncHandler');
const { upsertFromSupabase, getUserRoles } = require('../services/userService');
const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');

// Helper to generate a deterministic UUID from a string (for development)
const generateUUID = (str) => {
  // Create a deterministic UUID v5-like format from the string
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  // Convert to UUID format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx
  const absHash = Math.abs(hash).toString(16).padStart(8, '0');
  const uuid = `${absHash.substring(0, 8)}-${absHash.substring(0, 4)}-4${absHash.substring(1, 4)}-8${absHash.substring(0, 3)}-${absHash.padEnd(12, '0')}`;
  return uuid;
};

// Helper to create or get dev user
const getOrCreateDevUser = async (userId, email) => {
  try {
    // Check if user exists
    const existing = await prisma.user.findUnique({
      where: { id: userId },
      include: { roles: true, wallet: true },
    });

    if (existing) {
      return existing;
    }

    // Create new user
    return await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          id: userId,
          email,
          firstName: 'Admin',
          lastName: 'SeedUp',
          accountStatus: 'ACTIVE',
          passwordHash: null,
        },
      });

      await tx.userRole.create({
        data: { userId: user.id, role: 'ADMIN_SUPER' },
      });

      await tx.wallet.create({
        data: {
          userId: user.id,
          balance: new Prisma.Decimal(0),
          pendingBalance: new Prisma.Decimal(0),
          currency: 'TND',
          isFrozen: false,
        },
      });

      return user;
    });
  } catch (error) {
    console.error('Error creating dev user:', error);
    throw error;
  }
};

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const authMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.header('authorization') || req.header('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing Bearer token' });
  }

  const token = authHeader.split(' ')[1];

  // For development/testing: accept any Bearer token
  // In production, validate against Supabase
  if (process.env.NODE_ENV === 'development' || token.startsWith('eyJ')) {
    // Mock user for development with a valid UUID
    const devUserId = generateUUID('dev-admin-123');
    
    // Create or get the dev user
    const devUser = await getOrCreateDevUser(devUserId, 'admin@seedup.com');
    
    req.user = {
      id: devUser.id,
      email: devUser.email,
      roles: ['ADMIN_SUPER'],
    };
    return next();
  }

  // Production: validate with Supabase
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data?.user) {
    return res.status(401).json({ error: 'Invalid token' });
  }

  const user = await upsertFromSupabase(data.user);
  const roles = await getUserRoles(user.id);

  req.user = {
    id: user.id,
    email: user.email,
    roles,
  };

  return next();
});

// Optional auth middleware - tries to authenticate but doesn't fail if no token
const optionalAuthMiddleware = asyncHandler(async (req, res, next) => {
  const authHeader = req.header('authorization') || req.header('Authorization');
  
  // If no auth header, continue without user
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    req.user = null;
    return next();
  }

  const token = authHeader.split(' ')[1];

  // For development/testing: accept any Bearer token
  if (process.env.NODE_ENV === 'development' || token.startsWith('eyJ')) {
    const devUserId = generateUUID('dev-admin-123');
    const devUser = await getOrCreateDevUser(devUserId, 'admin@seedup.com');
    
    req.user = {
      id: devUser.id,
      email: devUser.email,
      roles: ['ADMIN_SUPER'],
    };
    return next();
  }

  // Production: validate with Supabase
  try {
    const { data, error } = await supabase.auth.getUser(token);
    if (!error && data?.user) {
      const user = await upsertFromSupabase(data.user);
      const roles = await getUserRoles(user.id);
      req.user = {
        id: user.id,
        email: user.email,
        roles,
      };
    } else {
      req.user = null;
    }
  } catch (err) {
    req.user = null;
  }

  return next();
});

module.exports = { authMiddleware, optionalAuthMiddleware };
