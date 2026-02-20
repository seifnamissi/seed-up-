let PrismaClient;
try {
  // Guard the optional Prisma dependency so the prototype backend can run
  // without a generated Prisma client or @prisma/client installed.
  PrismaClient = require('@prisma/client').PrismaClient;
} catch (err) {
  console.warn('[prisma/seed] @prisma/client not available. Migration/seed skipped.');
  // Exit gracefully; this script is only for migrating data to Postgres/Prisma.
  process.exit(0);
}
const fs = require('fs');
const path = require('path');

const prisma = new PrismaClient();
const DATA_FILE = path.join(__dirname, '../data.json');

async function main() {
  console.log('Seeding database...');

  let data = { users: [], projects: [], investments: [] };
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    data = JSON.parse(raw);
  } catch (e) {
    console.log('No data.json found or invalid, skipping migration.');
  }

  // 1. Ensure Users exist (upsert by ID if possible, otherwise create)
  // Since data.json doesn't really store users fully, we infer them from IDs found in projects/investments
  const userIds = new Set();
  
  // Collect all unique user IDs
  data.projects.forEach(p => userIds.add(p.ownerId));
  data.investments.forEach(i => userIds.add(i.investorId));
  // Add some default test users if not present
  userIds.add('user-1');
  userIds.add('porteur-1');
  userIds.add('investor-1');
  userIds.add('admin-1');

  for (const uid of userIds) {
    let role = 'investor';
    if (uid.includes('porteur')) role = 'porteur';
    if (uid.includes('admin')) role = 'admin';

    await prisma.user.upsert({
      where: { id: uid }, // Note: Schema uses UUID but we allow string IDs for legacy compat during seed
      // For the schema constraint `email @unique`, we need fake emails
      update: {},
      create: {
        id: uid,
        email: `${uid}@example.com`,
        role: role
      }
    });
  }

  // 2. Migrate Projects
  for (const p of data.projects) {
    await prisma.project.upsert({
      where: { id: p.id },
      update: {},
      create: {
        id: p.id,
        title: p.title,
        shortDescription: p.shortDescription,
        fullDescription: p.fullDescription,
        ownerId: p.ownerId,
        category: p.category,
        amountRequested: Number(p.amountRequested),
        amountRaised: Number(p.amountRaised),
        interestRate: p.interestRate,
        durationMonths: p.durationMonths,
        status: p.status,
        milestones: p.milestones || [],
        images: p.images || [],
        createdAt: p.createdAt ? new Date(p.createdAt) : new Date(),
        updatedAt: p.updatedAt ? new Date(p.updatedAt) : new Date(),
      }
    });
  }

  // 3. Migrate Investments
  for (const inv of data.investments) {
    await prisma.investment.upsert({
      where: { id: inv.id },
      update: {},
      create: {
        id: inv.id,
        projectId: inv.projectId,
        investorId: inv.investorId,
        amount: Number(inv.amount),
        status: inv.status,
        date: inv.date ? new Date(inv.date) : new Date(),
      }
    });
  }

  console.log('Seeding completed.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
