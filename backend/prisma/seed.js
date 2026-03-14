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

  // Create/get porteur and admin users for seeding projects
  const porteur1 = await prisma.user.upsert({
    where: { email: 'porteur@example.com' },
    update: {},
    create: {
      email: 'porteur@example.com',
      firstName: 'Ahmed',
      lastName: 'Ben Salem',
      roles: {
        create: [{ role: 'PORTEUR' }]
      }
    }
  });

  const porteur2 = await prisma.user.upsert({
    where: { email: 'porteur2@example.com' },
    update: {},
    create: {
      email: 'porteur2@example.com',
      firstName: 'Fatima',
      lastName: 'El Arbi',
      roles: {
        create: [{ role: 'PORTEUR' }]
      }
    }
  });

  const porteur3 = await prisma.user.upsert({
    where: { email: 'porteur3@example.com' },
    update: {},
    create: {
      email: 'porteur3@example.com',
      firstName: 'Mohamed',
      lastName: 'Khaled',
      roles: {
        create: [{ role: 'PORTEUR' }]
      }
    }
  });

  for (const uid of userIds) {
    let roleType = 'INVESTOR';
    if (uid.includes('porteur')) roleType = 'PORTEUR';
    if (uid.includes('admin')) roleType = 'ADMIN_SUPER';

    try {
      await prisma.user.upsert({
        where: { id: uid },
        update: {},
        create: {
          id: uid,
          email: `${uid}@example.com`,
          roles: {
            create: [{ role: roleType }]
          }
        }
      });
    } catch (e) {
      // User might already exist, skip
    }
  }

  // 2. Create Sample Projects (if they don't exist)
  const sampleProjects = [
    {
      title: 'Ferme Solaire du Sahara',
      description: 'Projet d\'installation de panneaux solaires pour alimenter 50 villages en électricité renouvelable. Cette ferme solaire aura une capacité de 5 MW et générera des emplois durables.',
      category: 'Énergie',
      fundingTarget: 500000,
      minimumInvestment: 1000,
      interestRate: 8.5,
      durationMonths: 60,
      riskLevel: 'LOW',
      porteurId: porteur1.id,
      status: 'ACTIVE',
      location: 'Tozeur, Tunisie'
    },
    {
      title: 'Plateforme E-Commerce Agricole',
      description: 'Une plateforme numérique connectant les agriculteurs aux consommateurs directement. Réduction des intermédiaires et augmentation des revenus paysans.',
      category: 'Technologie',
      fundingTarget: 250000,
      minimumInvestment: 500,
      interestRate: 12.0,
      durationMonths: 36,
      riskLevel: 'MODERATE',
      porteurId: porteur2.id,
      status: 'ACTIVE',
      location: 'Tunis, Tunisie'
    },
    {
      title: 'Expansion d\'Usine de Textile',
      description: 'Expansion de nos installations de production pour augmenter la capacité de 150%. Création de 200 nouveaux emplois et export vers le marché européen.',
      category: 'Industrie',
      fundingTarget: 750000,
      minimumInvestment: 2000,
      interestRate: 7.5,
      durationMonths: 48,
      riskLevel: 'LOW',
      porteurId: porteur1.id,
      status: 'ACTIVE',
      location: 'Sfax, Tunisie'
    },
    {
      title: 'Chaîne de Cliniques Privées',
      description: 'Développement d\'une chaîne de 10 cliniques modernes dans les régions rurales. Services médicaux de qualité avec équipements dernier cri.',
      category: 'Services',
      fundingTarget: 1000000,
      minimumInvestment: 5000,
      interestRate: 10.0,
      durationMonths: 60,
      riskLevel: 'MODERATE',
      porteurId: porteur2.id,
      status: 'ACTIVE',
      location: 'Sousse, Tunisie'
    },
    {
      title: 'Ferme Laitière Biologique',
      description: 'Exploitation laitière biologique certifiée. Production de lait et dérivés (yaourt, fromage) avec pratiques durables et respectueuses de l\'environnement.',
      category: 'Agriculture',
      fundingTarget: 350000,
      minimumInvestment: 750,
      interestRate: 9.0,
      durationMonths: 48,
      riskLevel: 'LOW',
      porteurId: porteur3.id,
      status: 'ACTIVE',
      location: 'Bizerte, Tunisie'
    },
    {
      title: 'Application Mobile de Logistique',
      description: 'Plateforme mobile révolutionnaire pour optimiser la chaîne logistique. Réduction des coûts de 40% et amélioration du service.',
      category: 'Technologie',
      fundingTarget: 400000,
      minimumInvestment: 1000,
      interestRate: 15.0,
      durationMonths: 36,
      riskLevel: 'HIGH',
      porteurId: porteur3.id,
      status: 'ACTIVE',
      location: 'Tunis, Tunisie'
    }
  ];

  for (const p of sampleProjects) {
    try {
      // Check if project already exists
      const existing = await prisma.project.findFirst({
        where: {
          title: p.title,
          porteurId: p.porteurId
        }
      });

      if (existing) {
        console.log(`Project "${p.title}" already exists, skipping...`);
        continue;
      }

      await prisma.project.create({
        data: {
          ...p,
          fundingTarget: p.fundingTarget.toString(),
          minimumInvestment: p.minimumInvestment.toString(),
          interestRate: p.interestRate.toString(),
          amountCollected: '0',
          minRate: p.interestRate.toString(),
          maxRate: (p.interestRate + 2).toString()
        }
      });
      console.log(`Created project: "${p.title}"`);
    } catch (e) {
      console.error(`Error creating project "${p.title}":`, e.message);
    }
  }

  // Also migrate projects from data.json if they exist
  for (const p of data.projects) {
    // Skip if project title already exists
    const exists = await prisma.project.findFirst({
      where: { title: p.title }
    });
    if (exists) continue;

    try {
      await prisma.project.create({
        data: {
          title: p.title,
          description: p.fullDescription || p.shortDescription || 'Project',
          porteurId: p.ownerId || porteur1.id,
          category: p.category,
          fundingTarget: Number(p.amountRequested) || 100000,
          minimumInvestment: 1000,
          interestRate: p.interestRate || 8,
          durationMonths: p.durationMonths || 36,
          status: p.status === 'ACTIVE' ? 'ACTIVE' : 'DRAFT',
          riskLevel: 'MODERATE',
          amountCollected: Number(p.amountRaised) || 0
        }
      });
    } catch (e) {
      // Silently skip duplicate projects
    }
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
