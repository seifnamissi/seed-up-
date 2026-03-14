const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function test() {
  const investments = await prisma.investment.findMany({
    include: { project: true, investor: true }
  });
  console.log('Total investments:', investments.length);
  investments.forEach(i => {
    console.log('- Project:', i.project?.title || 'N/A', '- Amount:', i.amount, '- Status:', i.status);
  });
}

test()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
