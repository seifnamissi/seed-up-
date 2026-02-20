const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');

function splitName(fullName) {
  if (!fullName) return { firstName: null, lastName: null };
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return { firstName: parts[0], lastName: null };
  return { firstName: parts.slice(0, -1).join(' '), lastName: parts.slice(-1)[0] };
}

async function upsertFromSupabase(supabaseUser) {
  const { id, email, user_metadata: metadata = {} } = supabaseUser;
  const fullName = metadata.full_name || metadata.name;
  const { firstName, lastName } = splitName(fullName);
  const phone = metadata.phone || metadata.phone_number || null;

  const existing = await prisma.user.findUnique({
    where: { id },
    include: { roles: true, wallet: true, kycProfile: true },
  });

  if (!existing) {
    return prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          id,
          email,
          firstName,
          lastName,
          phone,
          accountStatus: 'ACTIVE',
          passwordHash: null,
        },
      });

      await tx.userRole.create({
        data: { userId: user.id, role: 'INVESTOR' },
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

      await tx.kycProfile.create({
        data: {
          userId: user.id,
          status: 'PENDING',
        },
      });

      return user;
    });
  }

  const updates = {};
  if (!existing.firstName && firstName) updates.firstName = firstName;
  if (!existing.lastName && lastName) updates.lastName = lastName;
  if (!existing.phone && phone) updates.phone = phone;

  if (Object.keys(updates).length > 0) {
    await prisma.user.update({
      where: { id },
      data: updates,
    });
  }

  if (!existing.wallet) {
    await prisma.wallet.create({
      data: {
        userId: id,
        balance: new Prisma.Decimal(0),
        pendingBalance: new Prisma.Decimal(0),
        currency: 'TND',
        isFrozen: false,
      },
    });
  }

  if (!existing.kycProfile) {
    await prisma.kycProfile.create({
      data: { userId: id, status: 'PENDING' },
    });
  }

  if (!existing.roles || existing.roles.length === 0) {
    await prisma.userRole.create({
      data: { userId: id, role: 'INVESTOR' },
    });
  }

  return prisma.user.findUnique({ where: { id }, include: { roles: true } });
}

async function getUserRoles(userId) {
  const roles = await prisma.userRole.findMany({
    where: { userId },
    select: { role: true },
  });
  return roles.map((r) => r.role);
}

module.exports = {
  upsertFromSupabase,
  getUserRoles,
};
