const { prisma } = require('../src/prisma/client');

const fallbackImage = 'https://images.unsplash.com/photo-1497436072909-f5e4be0bb5e1?auto=format&fit=crop&w=1200&q=80';

async function main() {
  const projects = await prisma.project.findMany({
    where: { imageUrl: { startsWith: '/uploads/' } },
  });

  for (const project of projects) {
    await prisma.project.update({
      where: { id: project.id },
      data: { imageUrl: fallbackImage },
    });
  }

  console.log(`Updated ${projects.length} project image(s)`);
}

main()
  .finally(() => prisma.$disconnect())
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
