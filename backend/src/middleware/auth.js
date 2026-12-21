const { createClient } = require('@supabase/supabase-js');
const { env } = require('../config/env');
const { asyncHandler } = require('../utils/asyncHandler');
const { upsertFromSupabase, getUserRoles } = require('../services/userService');
const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');
const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-production';

const resolveJwtUserId = (decoded) => {
  return decoded?.id || decoded?.userId || decoded?.user_id || decoded?.sub || null;
};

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

// Helper to create or get a fallback dev user and keep roles in sync.
const getOrCreateDevUser = async (userId, email, roles = ['INVESTOR']) => {
  try {
    const normalizedRoles = Array.from(new Set((roles || []).map(normalizeRole)));

    // Helper: sync missing roles and return up-to-date user.
    const syncRoles = async (user) => {
      const existingRoleSet = new Set(user.roles.map((r) => r.role));
      const missingRoles = normalizedRoles.filter((role) => !existingRoleSet.has(role));
      if (missingRoles.length > 0) {
        await prisma.userRole.createMany({
          data: missingRoles.map((role) => ({ userId: user.id, role })),
          skipDuplicates: true,
        });
        return prisma.user.findUnique({
          where: { id: user.id },
          include: { roles: true, wallet: true },
        });
      }
      return user;
    };

    // 1. Look up by the derived userId first.
    const byId = await prisma.user.findUnique({
      where: { id: userId },
      include: { roles: true, wallet: true },
    });
    if (byId) return syncRoles(byId);

    // 2. If not found by ID, look up by email (handles the case where the
    //    same email already exists under a different generated ID).
    if (email) {
      const byEmail = await prisma.user.findUnique({
        where: { email },
        include: { roles: true, wallet: true },
      });
      if (byEmail) return syncRoles(byEmail);
    }

    // 3. Create a brand-new user if neither lookup found anything.
    try {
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

        await tx.userRole.createMany({
          data: normalizedRoles.map((role) => ({ userId: user.id, role })),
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

        return tx.user.findUnique({
          where: { id: user.id },
          include: { roles: true, wallet: true },
        });
      });
    } catch (createError) {
      // Race condition: another concurrent request already created this email/id.
      // Fall back to finding the existing user and syncing roles.
      if (createError?.code === 'P2002') {
        const fallback = await prisma.user.findFirst({
          where: { OR: [{ id: userId }, ...(email ? [{ email }] : [])] },
          include: { roles: true, wallet: true },
        });
        if (fallback) return syncRoles(fallback);
      }
      throw createError;
    }
  } catch (error) {
    console.error('Error creating dev user:', error);
    throw error;
  }
};

const normalizeRole = (role) => {
  const value = String(role || '').toUpperCase();
  if (['ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL', 'PORTEUR', 'INVESTOR'].includes(value)) {
    return value;
  }
  return 'INVESTOR';
};

const resolveDevRolesFromToken = (decoded) => {
  const candidates = [];

  if (Array.isArray(decoded?.roles)) {
    candidates.push(...decoded.roles);
  } else if (typeof decoded?.roles === 'string') {
    candidates.push(decoded.roles);
  }

  if (decoded?.role) candidates.push(decoded.role);
  if (decoded?.user_role) candidates.push(decoded.user_role);
  if (decoded?.app_role) candidates.push(decoded.app_role);

  const normalized = Array.from(new Set(candidates.map(normalizeRole)));
  return normalized.length > 0 ? normalized : ['INVESTOR'];
};

const resolveDevIdentityFromToken = (token) => {
  const decoded = jwt.decode(token);

  if (!decoded || typeof decoded !== 'object') {
    return {
      userId: generateUUID('dev-investor-fallback'),
      email: 'dev-investor@seedup.local',
      roles: ['INVESTOR'],
    };
  }

  const rawId = decoded.id || decoded.user_id || decoded.sub || decoded.uid;
  const rawEmail = decoded.email;

  const stableId = rawId
    ? (String(rawId).match(/^[0-9a-fA-F-]{36}$/) ? String(rawId) : generateUUID(String(rawId)))
    : generateUUID(`dev-fallback-${rawEmail || 'user'}`);

  const email = rawEmail ? String(rawEmail) : `${stableId.slice(0, 8)}@seedup.local`;

  return {
    userId: stableId,
    email,
    roles: resolveDevRolesFromToken(decoded),
  };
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

  // Try JWT first (for web app with local auth)
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const jwtUserId = resolveJwtUserId(decoded);
    if (!jwtUserId) {
      return res.status(401).json({ error: 'Invalid token payload' });
    }
    
    // Get user from database with roles
    const user = await prisma.user.findUnique({
      where: { id: String(jwtUserId) },
      include: { roles: true },
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    if (user.accountStatus === 'SUSPENDED') {
      return res.status(403).json({ error: 'Account suspended' });
    }

    if (user.accountStatus === 'DELETED') {
      return res.status(403).json({ error: 'Account deleted' });
    }

    req.user = {
      id: user.id,
      email: user.email,
      roles: user.roles.map((r) => r.role),
    };
    return next();
  } catch (jwtError) {
    // JWT validation failed, try development/Supabase path
  }

  // Development fallback: map any token to a stable dev identity.
  // This avoids forcing every request into the same admin account.
  if (process.env.NODE_ENV === 'development') {
    const identity = resolveDevIdentityFromToken(token);
    const devUser = await getOrCreateDevUser(identity.userId, identity.email, identity.roles);
    const roles = Array.isArray(devUser.roles) && devUser.roles.length
      ? devUser.roles.map((r) => r.role)
      : identity.roles;
    
    req.user = {
      id: devUser.id,
      email: devUser.email,
      roles,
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

  // Try JWT first
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const jwtUserId = resolveJwtUserId(decoded);
    if (!jwtUserId) {
      req.user = null;
      return next();
    }
    
    const user = await prisma.user.findUnique({
      where: { id: String(jwtUserId) },
      include: { roles: true },
    });

    if (user && user.accountStatus !== 'SUSPENDED' && user.accountStatus !== 'DELETED') {
      req.user = {
        id: user.id,
        email: user.email,
        roles: user.roles.map((r) => r.role),
      };
      return next();
    }
  } catch (jwtError) {
    // JWT validation failed, try other methods
  }

  // Development fallback: map token to a stable dev identity.
  if (process.env.NODE_ENV === 'development') {
    const identity = resolveDevIdentityFromToken(token);
    const devUser = await getOrCreateDevUser(identity.userId, identity.email, identity.roles);
    const roles = Array.isArray(devUser.roles) && devUser.roles.length
      ? devUser.roles.map((r) => r.role)
      : identity.roles;
    
    req.user = {
      id: devUser.id,
      email: devUser.email,
      roles,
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
