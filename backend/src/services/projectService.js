const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');

async function listProjects(user, status) {
  // Check if user is admin
  const isAdmin = user?.roles && (
    Array.isArray(user.roles) 
      ? user.roles.some((r) => r.startsWith('ADMIN'))
      : user.roles.startsWith?.('ADMIN')
  );
  
  let projects;
  if (isAdmin) {
    // Admin sees all projects EXCEPT archived ones (CLOSED)
    const where = { status: { not: 'CLOSED' } };
    if (status) {
      where.status = status;
    }

    projects = await prisma.project.findMany({ 
      where,
      include: { porteur: true },
      orderBy: { createdAt: 'desc' } 
    });
  } else {
    // Regular users see only ACTIVE projects
    const where = { status: 'ACTIVE' };
    if (status) {
      where.status = status;
    }

    projects = await prisma.project.findMany({
      where,
      include: { porteur: true },
      orderBy: { createdAt: 'desc' },
    });
  }
  
  // Serialize Decimal values to numbers
  return projects.map(p => ({
    ...p,
    fundingTarget: parseFloat(p.fundingTarget.toString()),
    minimumInvestment: parseFloat(p.minimumInvestment.toString()),
    interestRate: p.interestRate ? parseFloat(p.interestRate.toString()) : null,
    amountCollected: parseFloat(p.amountCollected.toString()),
  }));
}

async function getProjectById(id, user) {
  const project = await prisma.project.findUnique({ where: { id }, include: { porteur: true } });
  if (!project) return null;

  if (project.status === 'ACTIVE') {
    return {
      ...project,
      fundingTarget: parseFloat(project.fundingTarget.toString()),
      minimumInvestment: parseFloat(project.minimumInvestment.toString()),
      interestRate: project.interestRate ? parseFloat(project.interestRate.toString()) : null,
      amountCollected: parseFloat(project.amountCollected.toString()),
    };
  }
  if (user?.roles?.some((r) => r.startsWith('ADMIN'))) {
    return {
      ...project,
      fundingTarget: parseFloat(project.fundingTarget.toString()),
      minimumInvestment: parseFloat(project.minimumInvestment.toString()),
      interestRate: project.interestRate ? parseFloat(project.interestRate.toString()) : null,
      amountCollected: parseFloat(project.amountCollected.toString()),
    };
  }
  if (user?.id && project.porteurId === user.id) {
    return {
      ...project,
      fundingTarget: parseFloat(project.fundingTarget.toString()),
      minimumInvestment: parseFloat(project.minimumInvestment.toString()),
      interestRate: project.interestRate ? parseFloat(project.interestRate.toString()) : null,
      amountCollected: parseFloat(project.amountCollected.toString()),
    };
  }

  return null;
}

async function createProject(input, userId) {
  const project = await prisma.project.create({
    data: {
      title: input.title,
      description: input.description,
      category: input.category,
      location: input.location,
      imageUrl: input.imageUrl,
      fundingTarget: new Prisma.Decimal(input.fundingTarget),
      minimumInvestment: new Prisma.Decimal(input.minimumInvestment),
      interestRate: input.interestRate ? new Prisma.Decimal(input.interestRate) : null,
      durationMonths: input.durationMonths,
      riskLevel: input.riskLevel,
      porteurId: userId,
      status: 'DRAFT',
    },
  });
  
  // Serialize Decimal values
  return {
    ...project,
    fundingTarget: parseFloat(project.fundingTarget.toString()),
    minimumInvestment: parseFloat(project.minimumInvestment.toString()),
    interestRate: project.interestRate ? parseFloat(project.interestRate.toString()) : null,
    amountCollected: parseFloat(project.amountCollected.toString()),
  };
}

async function submitProject(id, userId) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;
  if (project.porteurId !== userId) {
    const err = new Error('Only owner can submit');
    err.statusCode = 403;
    throw err;
  }

  const updated = await prisma.project.update({
    where: { id },
    data: { status: 'PENDING_APPROVAL' },
  });

  // Serialize Decimal values
  return {
    ...updated,
    fundingTarget: parseFloat(updated.fundingTarget.toString()),
    minimumInvestment: parseFloat(updated.minimumInvestment.toString()),
    interestRate: updated.interestRate ? parseFloat(updated.interestRate.toString()) : null,
    amountCollected: parseFloat(updated.amountCollected.toString()),
  };
}

async function approveProject(id, adminId) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;

  const updated = await prisma.project.update({
    where: { id },
    data: { status: 'DRAFT' },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'PROJECT_APPROVE',
      targetEntity: 'Project',
      targetId: id,
      details: { previousStatus: project.status, newStatus: 'DRAFT' },
    },
  });

  // Serialize Decimal values
  return {
    ...updated,
    fundingTarget: parseFloat(updated.fundingTarget.toString()),
    minimumInvestment: parseFloat(updated.minimumInvestment.toString()),
    interestRate: updated.interestRate ? parseFloat(updated.interestRate.toString()) : null,
    amountCollected: parseFloat(updated.amountCollected.toString()),
  };
}

async function authorizeDisbursement(id, adminId) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;

  if (project.amountCollected.lt(project.fundingTarget.mul(0.7))) {
    const err = new Error('Funding threshold not reached');
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.project.update({
    where: { id },
    data: { status: 'FUNDED' },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'DISBURSE_FUNDS',
      targetEntity: 'Project',
      targetId: id,
      details: { previousStatus: project.status, newStatus: 'FUNDED' },
    },
  });

  // Serialize Decimal values
  return {
    ...updated,
    fundingTarget: parseFloat(updated.fundingTarget.toString()),
    minimumInvestment: parseFloat(updated.minimumInvestment.toString()),
    interestRate: updated.interestRate ? parseFloat(updated.interestRate.toString()) : null,
    amountCollected: parseFloat(updated.amountCollected.toString()),
  };
}

async function archiveProject(id, adminId) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;

  const updated = await prisma.project.update({
    where: { id },
    data: { status: 'CLOSED', endDate: new Date() },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'OTHER',
      targetEntity: 'Project',
      targetId: id,
      details: { 
        action: 'ARCHIVE_PROJECT',
        previousStatus: project.status, 
        newStatus: 'CLOSED' 
      },
    },
  });

  // Serialize Decimal values
  return {
    ...updated,
    fundingTarget: parseFloat(updated.fundingTarget.toString()),
    minimumInvestment: parseFloat(updated.minimumInvestment.toString()),
    interestRate: updated.interestRate ? parseFloat(updated.interestRate.toString()) : null,
    amountCollected: parseFloat(updated.amountCollected.toString()),
  };
}

async function updateProjectStatus(id, status, adminId, force = false) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;

  if (status === 'FUNDED' && !force) {
    const collected = parseFloat(project.amountCollected.toString());
    const target = parseFloat(project.fundingTarget.toString());
    const percentage = (collected / target) * 100;
    
    if (project.amountCollected.lt(project.fundingTarget.mul(0.7))) {
      const err = new Error(`Cannot set to FUNDED: Project has only ${percentage.toFixed(1)}% funding. Minimum 70% required.`);
      err.statusCode = 400;
      throw err;
    }
  }

  const updated = await prisma.project.update({
    where: { id },
    data: { status },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'OTHER',
      targetEntity: 'Project',
      targetId: id,
      details: { previousStatus: project.status, newStatus: status, action: 'UPDATE_STATUS' },
    },
  });

  // Serialize Decimal values
  return {
    ...updated,
    fundingTarget: parseFloat(updated.fundingTarget.toString()),
    minimumInvestment: parseFloat(updated.minimumInvestment.toString()),
    interestRate: updated.interestRate ? parseFloat(updated.interestRate.toString()) : null,
    amountCollected: parseFloat(updated.amountCollected.toString()),
  };
}

async function getArchivedProjects() {
  const projects = await prisma.project.findMany({
    where: { status: 'CLOSED' },
    include: { porteur: true },
    orderBy: { updatedAt: 'desc' },
  });

  // Serialize Decimal values
  return projects.map(p => ({
    ...p,
    fundingTarget: parseFloat(p.fundingTarget.toString()),
    minimumInvestment: parseFloat(p.minimumInvestment.toString()),
    interestRate: p.interestRate ? parseFloat(p.interestRate.toString()) : null,
    amountCollected: parseFloat(p.amountCollected.toString()),
  }));
}

module.exports = {
  listProjects,
  getProjectById,
  createProject,
  submitProject,
  approveProject,
  authorizeDisbursement,
  archiveProject,
  updateProjectStatus,
  getArchivedProjects,
};
