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
const crypto = require('crypto');

const prisma = new PrismaClient();
const DATA_FILE = path.join(__dirname, '../data.json');

function toDateAfterDays(days) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d;
}

function hashPassword(password) {
  return crypto.createHash('sha256').update(password).digest('hex');
}

async function main() {
  console.log('Seeding database...');
  const defaultPasswordHash = hashPassword('Seedup123!');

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
    update: {
      passwordHash: defaultPasswordHash,
      accountStatus: 'ACTIVE',
    },
    create: {
      email: 'porteur@example.com',
      firstName: 'Ahmed',
      lastName: 'Ben Salem',
      passwordHash: defaultPasswordHash,
      accountStatus: 'ACTIVE',
      roles: {
        create: [{ role: 'PORTEUR' }]
      }
    }
  });

  const porteur2 = await prisma.user.upsert({
    where: { email: 'porteur2@example.com' },
    update: {
      passwordHash: defaultPasswordHash,
      accountStatus: 'ACTIVE',
    },
    create: {
      email: 'porteur2@example.com',
      firstName: 'Fatima',
      lastName: 'El Arbi',
      passwordHash: defaultPasswordHash,
      accountStatus: 'ACTIVE',
      roles: {
        create: [{ role: 'PORTEUR' }]
      }
    }
  });

  const porteur3 = await prisma.user.upsert({
    where: { email: 'porteur3@example.com' },
    update: {
      passwordHash: defaultPasswordHash,
      accountStatus: 'ACTIVE',
    },
    create: {
      email: 'porteur3@example.com',
      firstName: 'Mohamed',
      lastName: 'Khaled',
      passwordHash: defaultPasswordHash,
      accountStatus: 'ACTIVE',
      roles: {
        create: [{ role: 'PORTEUR' }]
      }
    }
  });

  const investorProfiles = [
    { email: 'investor1@example.com', firstName: 'Youssef', lastName: 'Mansouri' },
    { email: 'investor2@example.com', firstName: 'Nour', lastName: 'Hammami' },
    { email: 'investor3@example.com', firstName: 'Rim', lastName: 'Trabelsi' },
  ];

  const investors = [];
  for (const investor of investorProfiles) {
    const user = await prisma.user.upsert({
      where: { email: investor.email },
      update: {
        firstName: investor.firstName,
        lastName: investor.lastName,
        passwordHash: defaultPasswordHash,
        accountStatus: 'ACTIVE',
      },
      create: {
        email: investor.email,
        firstName: investor.firstName,
        lastName: investor.lastName,
        passwordHash: defaultPasswordHash,
        accountStatus: 'ACTIVE',
        roles: {
          create: [{ role: 'INVESTOR' }],
        },
      },
    });
    investors.push(user);

    await prisma.userRole.upsert({
      where: {
        userId_role: {
          userId: user.id,
          role: 'INVESTOR',
        },
      },
      update: {},
      create: {
        userId: user.id,
        role: 'INVESTOR',
      },
    });
  }

  for (const uid of userIds) {
    let roleType = 'INVESTOR';
    if (uid.includes('porteur')) roleType = 'PORTEUR';
    if (uid.includes('admin')) roleType = 'ADMIN_SUPER';

    try {
      await prisma.user.upsert({
        where: { id: uid },
        update: {
          passwordHash: defaultPasswordHash,
          accountStatus: 'ACTIVE',
        },
        create: {
          id: uid,
          email: `${uid}@example.com`,
          passwordHash: defaultPasswordHash,
          accountStatus: 'ACTIVE',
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
      location: 'Tozeur, Tunisie',
      imageUrl: 'https://images.unsplash.com/photo-1509391366360-2e959784a276?auto=format&fit=crop&w=1200&q=80',
      startDate: toDateAfterDays(-45),
      endDate: toDateAfterDays(120),
      amountCollected: 186000,
      isSpecial: false,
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
      location: 'Tunis, Tunisie',
      imageUrl: 'https://images.unsplash.com/photo-1460925895917-afdab827c52f?auto=format&fit=crop&w=1200&q=80',
      startDate: toDateAfterDays(-30),
      endDate: toDateAfterDays(90),
      amountCollected: 98000,
      isSpecial: true,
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
      location: 'Sfax, Tunisie',
      imageUrl: 'https://images.unsplash.com/photo-1581091215367-59ab6dcef5f8?auto=format&fit=crop&w=1200&q=80',
      startDate: toDateAfterDays(-55),
      endDate: toDateAfterDays(75),
      amountCollected: 321000,
      isSpecial: false,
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
      location: 'Sousse, Tunisie',
      imageUrl: 'https://images.unsplash.com/photo-1516549655169-df83a0774514?auto=format&fit=crop&w=1200&q=80',
      startDate: toDateAfterDays(-80),
      endDate: toDateAfterDays(60),
      amountCollected: 610000,
      isSpecial: false,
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
      location: 'Bizerte, Tunisie',
      imageUrl: 'https://images.unsplash.com/photo-1516467508483-a7212febe31a?auto=format&fit=crop&w=1200&q=80',
      startDate: toDateAfterDays(-20),
      endDate: toDateAfterDays(150),
      amountCollected: 72000,
      isSpecial: false,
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
      location: 'Tunis, Tunisie',
      imageUrl: 'https://images.unsplash.com/photo-1556740738-b6a63e27c4df?auto=format&fit=crop&w=1200&q=80',
      startDate: toDateAfterDays(-15),
      endDate: toDateAfterDays(100),
      amountCollected: 54000,
      isSpecial: true,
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
        await prisma.project.update({
          where: { id: existing.id },
          data: {
            description: p.description,
            category: p.category,
            fundingTarget: p.fundingTarget.toString(),
            minimumInvestment: p.minimumInvestment.toString(),
            interestRate: p.interestRate.toString(),
            durationMonths: p.durationMonths,
            riskLevel: p.riskLevel,
            location: p.location,
            imageUrl: p.imageUrl,
            startDate: p.startDate,
            endDate: p.endDate,
            amountCollected: p.amountCollected.toString(),
            minRate: p.interestRate.toString(),
            maxRate: (p.interestRate + 2).toString(),
            isSpecial: p.isSpecial,
            status: p.status,
          },
        });
        console.log(`Project "${p.title}" already exists, updated with rich data...`);
        continue;
      }

      await prisma.project.create({
        data: {
          ...p,
          fundingTarget: p.fundingTarget.toString(),
          minimumInvestment: p.minimumInvestment.toString(),
          interestRate: p.interestRate.toString(),
          amountCollected: p.amountCollected.toString(),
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

  // 3. Create ProjectRewards (contreparties) for each project
  const rewards = [
    {
      title: 'Supporter Classique',
      description: 'Accès aux mises à jour du projet et certificat de participation',
      minimumAmount: 1000,
      stock: 100
    },
    {
      title: 'Contributeur Premium',
      description: 'Certificat encadré + invitation à l\'événement de lancement',
      minimumAmount: 5000,
      stock: 50
    },
    {
      title: 'Partenaire Stratégique',
      description: 'Inclusion dans le rapport annuel + réunion avec l\'équipe de direction',
      minimumAmount: 25000,
      stock: 10
    },
    {
      title: 'Mentor Financier',
      description: 'Accès complet aux données financières + conseil stratégique',
      minimumAmount: 100000,
      stock: 5
    }
  ];

  // Get all created projects
  const projects = await prisma.project.findMany({
    where: {
      status: 'ACTIVE'
    }
  });

  // Add rewards to each project
  for (const project of projects) {
    for (let i = 0; i < rewards.length; i++) {
      try {
        const existingReward = await prisma.projectReward.findFirst({
          where: {
            projectId: project.id,
            title: rewards[i].title,
          },
        });

        if (!existingReward) {
          await prisma.projectReward.create({
            data: {
              projectId: project.id,
              title: rewards[i].title,
              description: rewards[i].description,
              minimumAmount: rewards[i].minimumAmount.toString(),
              stock: rewards[i].stock,
              claimedCount: 0
            }
          });
        }
      } catch (e) {
        // Reward might already exist
      }
    }
  }

  // 4. Seed demo investments to populate contributors/progress
  const activeProjects = await prisma.project.findMany({
    where: { status: 'ACTIVE' },
    include: {
      rewards: { orderBy: { minimumAmount: 'asc' } },
      investments: true,
    },
  });

  for (const project of activeProjects) {
    if (project.investments.length > 0) continue;

    const investmentPlan = [
      { investor: investors[0], amount: 12000 },
      { investor: investors[1], amount: 7500 },
      { investor: investors[2], amount: 4200 },
    ];

    for (const item of investmentPlan) {
      const eligibleRewards = project.rewards.filter((r) => Number(r.minimumAmount) <= item.amount);
      const selectedReward = eligibleRewards.length > 0 ? eligibleRewards[eligibleRewards.length - 1] : null;

      await prisma.investment.create({
        data: {
          investorId: item.investor.id,
          projectId: project.id,
          rewardId: selectedReward?.id,
          amount: item.amount.toString(),
          status: 'ACTIVE',
        },
      });

      if (selectedReward) {
        await prisma.projectReward.update({
          where: { id: selectedReward.id },
          data: { claimedCount: { increment: 1 } },
        });
      }
    }

    const totalCollected = investmentPlan.reduce((sum, inv) => sum + inv.amount, 0);
    await prisma.project.update({
      where: { id: project.id },
      data: { amountCollected: totalCollected.toString() },
    });
  }

  // 5. Seed comments (with one reply thread) for each active project
  const projectsWithComments = await prisma.project.findMany({
    where: { status: 'ACTIVE' },
    include: { comments: true },
  });

  for (const project of projectsWithComments) {
    if (project.comments.length > 0) continue;

    const rootComment = await prisma.projectComment.create({
      data: {
        projectId: project.id,
        authorId: investors[0].id,
        content: 'Projet tres prometteur. Pouvez-vous confirmer le calendrier de mise en service?',
      },
    });

    await prisma.projectComment.create({
      data: {
        projectId: project.id,
        authorId: investors[1].id,
        content: 'Bonne initiative locale. Je viens de contribuer, bravo a l\'equipe!',
      },
    });

    await prisma.projectComment.create({
      data: {
        projectId: project.id,
        authorId: project.porteurId,
        content: 'Merci pour votre confiance. La premiere etape operationnelle est prevue sous 6 semaines.',
        parentCommentId: rootComment.id,
      },
    });
  }

  // 6. Migrate Investments from data.json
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
