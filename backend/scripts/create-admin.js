const { PrismaClient } = require('@prisma/client');
const crypto = require('crypto');

const prisma = new PrismaClient();

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  const email = 'admin@seedup.local';
  const password = 'Admin123!';

  const user = await prisma.user.upsert({
    where: { email },
    update: {
      firstName: 'Admin',
      lastName: 'SeedUp',
      accountStatus: 'ACTIVE',
      passwordHash: hashPassword(password),
    },
    create: {
      email,
      firstName: 'Admin',
      lastName: 'SeedUp',
      accountStatus: 'ACTIVE',
      passwordHash: hashPassword(password),
    },
  });

  await prisma.userRole.upsert({
    where: {
      userId_role: {
        userId: user.id,
        role: 'ADMIN_SUPER',
      },
    },
    update: {},
    create: {
      userId: user.id,
      role: 'ADMIN_SUPER',
    },
  });

  console.log('ADMIN_READY');
  console.log(`email=${email}`);
  console.log(`password=${password}`);
}

main()
  .catch((error) => {
    console.error('ADMIN_CREATE_ERROR');
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
