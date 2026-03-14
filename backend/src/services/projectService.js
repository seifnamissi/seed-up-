const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');
const notificationService = require('./notificationService');

const PROGRESS_UPDATE_ENTITY = 'PROJECT_PROGRESS_UPDATE';
const MAX_DECIMAL_14_2 = 999999999999.99;
const MAX_DECIMAL_5_2 = 999.99;

function ensureDecimalWithinRange(field, value, maxAbsValue) {
  if (value === undefined || value === null || value === '') return;
  const numericValue = Number(value);
  if (!Number.isFinite(numericValue)) {
    const err = new Error(`${field} is invalid`);
    err.statusCode = 400;
    throw err;
  }
  if (Math.abs(numericValue) > maxAbsValue) {
    const err = new Error(`${field} is too large`);
    err.statusCode = 400;
    throw err;
  }
}

function serializeProject(project) {
  return {
    ...project,
    fundingTarget: parseFloat(project.fundingTarget.toString()),
    minimumInvestment: parseFloat(project.minimumInvestment.toString()),
    interestRate: project.interestRate ? parseFloat(project.interestRate.toString()) : null,
    amountCollected: parseFloat(project.amountCollected.toString()),
    riskLevel: project.riskLevel || 'MODERATE',
    minRate: project.minRate ? parseFloat(project.minRate.toString()) : null,
    maxRate: project.maxRate ? parseFloat(project.maxRate.toString()) : null,
  };
}

async function getProjectLatestRejectionReason(projectId) {
  const log = await prisma.adminActionLog.findFirst({
    where: {
      targetEntity: 'Project',
      targetId: projectId,
      details: {
        path: ['newStatus'],
        equals: 'REJECTED',
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return log?.details?.reason || null;
}

async function notifyProjectStatusChange(project, status, adminId, reason = null) {
  const statusLabelMap = {
    DRAFT: 'Brouillon',
    PENDING_APPROVAL: 'En attente de validation',
    ACTIVE: 'Accepte',
    FUNDED: 'Finance',
    CLOSED: 'Cloture',
    DEFAULTED: 'En defaut',
    REJECTED: 'Refuse',
  };

  const statusLabel = statusLabelMap[status] || status;
  const reasonText = reason ? ` Motif: ${reason}` : '';

  await notificationService.createNotification({
    userId: project.porteurId,
    type: 'IN_APP',
    title: `Mise a jour statut projet: ${project.title}`,
    message: `Le statut de votre projet est maintenant "${statusLabel}".${reasonText}`,
  });

  if (adminId) {
    await prisma.adminActionLog.create({
      data: {
        adminId,
        actionType: 'OTHER',
        targetEntity: 'Project',
        targetId: project.id,
        details: {
          action: 'NOTIFY_PROJECT_STATUS_CHANGE',
          notifiedStatus: status,
          reason,
        },
      },
    });
  }
}

async function listProjects(user, status) {
  // Check if user is admin
  const isAdmin = user?.roles && (
    Array.isArray(user.roles) 
      ? user.roles.some((r) => r.startsWith('ADMIN'))
      : user.roles.startsWith?.('ADMIN')
  );
  
  let projects;
  if (isAdmin) {
    // Admin sees all regular projects EXCEPT archived ones (CLOSED)
    const where = { status: { not: 'CLOSED' }, isSpecial: false };
    if (status) {
      where.status = status;
    }

    projects = await prisma.project.findMany({ 
      where,
      include: { porteur: true },
      orderBy: { createdAt: 'desc' } 
    });
  } else {
    // Regular users see only ACTIVE regular projects
    const where = { status: 'ACTIVE', isSpecial: false };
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
  return projects.map(serializeProject);
}

async function listSpecialProjects(user, status) {
  const isAdmin = user?.roles && (
    Array.isArray(user.roles)
      ? user.roles.some((r) => r.startsWith('ADMIN'))
      : user.roles.startsWith?.('ADMIN')
  );

  const where = {
    isSpecial: true,
    ...(isAdmin ? {} : { status: 'ACTIVE' }),
  };

  if (status) {
    where.status = status;
  }

  const projects = await prisma.project.findMany({
    where,
    include: { porteur: true },
    orderBy: { createdAt: 'desc' },
  });

  return projects.map(serializeProject);
}

async function getProjectById(id, user) {
  const project = await prisma.project.findUnique({ where: { id }, include: { porteur: true } });
  if (!project) return null;

  if (project.status === 'ACTIVE') {
    return serializeProject(project);
  }
  if (user?.roles?.some((r) => r.startsWith('ADMIN'))) {
    return serializeProject(project);
  }
  if (user?.id && project.porteurId === user.id) {
    const rejectionReason = await getProjectLatestRejectionReason(project.id);
    return {
      ...serializeProject(project),
      rejectionReason,
    };
  }

  return null;
}

async function createProject(input, userId) {
  ensureDecimalWithinRange('fundingTarget', input.fundingTarget, MAX_DECIMAL_14_2);
  ensureDecimalWithinRange('minimumInvestment', input.minimumInvestment, MAX_DECIMAL_14_2);
  ensureDecimalWithinRange('interestRate', input.interestRate, MAX_DECIMAL_5_2);
  ensureDecimalWithinRange('minRate', input.minRate, MAX_DECIMAL_5_2);
  ensureDecimalWithinRange('maxRate', input.maxRate, MAX_DECIMAL_5_2);

  const project = await prisma.$transaction(async (tx) => {
    const createdProject = await tx.project.create({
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
        isSpecial: Boolean(input.isSpecial),
        minRate: input.minRate ? new Prisma.Decimal(input.minRate) : null,
        maxRate: input.maxRate ? new Prisma.Decimal(input.maxRate) : null,
        porteurId: userId,
        status: input.status || 'PENDING_APPROVAL',
      },
    });

    if (Array.isArray(input.documents) && input.documents.length > 0) {
      await tx.projectDocument.createMany({
        data: input.documents.map((doc) => ({
          projectId: createdProject.id,
          type: doc.type,
          url: doc.url,
          fileName: doc.fileName,
          mimeType: doc.mimeType,
          size: Number(doc.size),
          uploadedBy: userId,
        })),
      });
    }

    return createdProject;
  });
  
  // Serialize Decimal values
  return serializeProject(project);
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

  await notifyProjectStatusChange(updated, 'PENDING_APPROVAL');

  return serializeProject(updated);
}

async function approveProject(id, adminId) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;

  const updated = await prisma.project.update({
    where: { id },
    data: { status: 'ACTIVE' },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'PROJECT_APPROVE',
      targetEntity: 'Project',
      targetId: id,
      details: { previousStatus: project.status, newStatus: 'ACTIVE' },
    },
  });

  await notifyProjectStatusChange(updated, 'ACTIVE', adminId);

  return serializeProject(updated);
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

  await notifyProjectStatusChange(updated, 'FUNDED', adminId);

  return serializeProject(updated);
}

async function updateProjectImage(id, imageUrl, adminId) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;

  const oldImageUrl = project.imageUrl;
  const updated = await prisma.project.update({
    where: { id },
    data: { imageUrl },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'OTHER',
      targetEntity: 'Project',
      targetId: id,
      details: { 
        action: 'UPDATE_PROJECT_IMAGE',
        oldImageUrl,
        newImageUrl: imageUrl
      },
    },
  });

  return serializeProject(updated);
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

  await notifyProjectStatusChange(updated, 'CLOSED', adminId);

  return serializeProject(updated);
}

async function updateProjectStatus(id, status, adminId, force = false, reason = null) {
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
      details: { previousStatus: project.status, newStatus: status, action: 'UPDATE_STATUS', reason },
    },
  });

  await notifyProjectStatusChange(updated, status, adminId, reason);

  return serializeProject(updated);
}

async function submitRateBid(projectId, userId, rate) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  if (!project.isSpecial) {
    const err = new Error('Project is not a special project');
    err.statusCode = 400;
    throw err;
  }

  if (project.status !== 'ACTIVE') {
    const err = new Error('Special project is not active');
    err.statusCode = 400;
    throw err;
  }

  const rateValue = new Prisma.Decimal(rate);
  if (project.minRate && rateValue.lt(project.minRate)) {
    const err = new Error('Rate below minimum');
    err.statusCode = 400;
    throw err;
  }
  if (project.maxRate && rateValue.gt(project.maxRate)) {
    const err = new Error('Rate above maximum');
    err.statusCode = 400;
    throw err;
  }

  const bid = await prisma.projectRateBid.upsert({
    where: { projectId_userId: { projectId, userId } },
    update: { rate: rateValue },
    create: { projectId, userId, rate: rateValue },
  });

  return {
    ...bid,
    rate: parseFloat(bid.rate.toString()),
  };
}

async function getRateSummary(projectId) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const aggregate = await prisma.projectRateBid.aggregate({
    where: { projectId },
    _avg: { rate: true },
    _min: { rate: true },
    _max: { rate: true },
    _count: { rate: true },
  });

  const bids = await prisma.projectRateBid.findMany({
    where: { projectId },
    include: { user: true },
    orderBy: { createdAt: 'desc' },
  });

  // Calculate distribution (count per rate)
  const distribution = {};
  bids.forEach((bid) => {
    const rate = parseFloat(bid.rate.toString());
    distribution[rate] = (distribution[rate] || 0) + 1;
  });

  // Convert to sorted array
  const distributionArray = Object.entries(distribution)
    .map(([rate, count]) => ({ rate: parseFloat(rate), count }))
    .sort((a, b) => b.rate - a.rate); // Sort by rate descending

  return {
    projectId,
    count: aggregate._count.rate || 0,
    averageRate: aggregate._avg.rate ? parseFloat(aggregate._avg.rate.toString()) : null,
    minRate: aggregate._min.rate ? parseFloat(aggregate._min.rate.toString()) : null,
    maxRate: aggregate._max.rate ? parseFloat(aggregate._max.rate.toString()) : null,
    distribution: distributionArray,
    bids: bids.map((bid) => ({
      id: bid.id,
      userId: bid.userId,
      userEmail: bid.user?.email || null,
      rate: parseFloat(bid.rate.toString()),
      createdAt: bid.createdAt,
    })),
  };
}

async function finalizeSpecialRate(projectId, finalRate, adminId) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  if (!project.isSpecial) {
    const err = new Error('Project is not special');
    err.statusCode = 400;
    throw err;
  }

  const rateValue = new Prisma.Decimal(finalRate);
  if (project.minRate && rateValue.lt(project.minRate)) {
    const err = new Error('Final rate below minimum');
    err.statusCode = 400;
    throw err;
  }
  if (project.maxRate && rateValue.gt(project.maxRate)) {
    const err = new Error('Final rate above maximum');
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.project.update({
    where: { id: projectId },
    data: {
      isSpecial: false,
      interestRate: rateValue,
      minRate: null,
      maxRate: null,
      status: project.status === 'DRAFT' ? 'ACTIVE' : project.status,
    },
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'OTHER',
      targetEntity: 'Project',
      targetId: projectId,
      details: { action: 'FINALIZE_SPECIAL_RATE', finalRate: finalRate },
    },
  });

  return serializeProject(updated);
}

async function listOwnerProjects(ownerId) {
  const projects = await prisma.project.findMany({
    where: { porteurId: ownerId },
    orderBy: { createdAt: 'desc' },
  });

  const enriched = await Promise.all(
    projects.map(async (project) => ({
      ...serializeProject(project),
      rejectionReason: project.status === 'REJECTED' ? await getProjectLatestRejectionReason(project.id) : null,
    }))
  );

  return enriched;
}

async function getOwnerProjectById(ownerId, projectId) {
  const project = await prisma.project.findFirst({
    where: { id: projectId, porteurId: ownerId },
  });

  if (!project) return null;

  const investments = await prisma.investment.findMany({
    where: { projectId, status: { in: ['ACTIVE', 'REPAID', 'LATE', 'DEFAULTED', 'PENDING'] } },
    orderBy: { createdAt: 'asc' },
    select: { createdAt: true, amount: true },
  });

  let cumulative = 0;
  const fundingHistory = investments.map((inv) => {
    cumulative += parseFloat(inv.amount.toString());
    return {
      date: inv.createdAt,
      amount: parseFloat(inv.amount.toString()),
      cumulativeAmount: cumulative,
    };
  });

  const progressUpdates = await listProjectProgressUpdatesForOwner(ownerId, projectId);

  return {
    ...serializeProject(project),
    rejectionReason: project.status === 'REJECTED' ? await getProjectLatestRejectionReason(project.id) : null,
    fundingHistory,
    progressUpdates,
  };
}

async function listProjectProgressUpdatesForOwner(ownerId, projectId) {
  const project = await prisma.project.findFirst({ where: { id: projectId, porteurId: ownerId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const updates = await prisma.adminActionLog.findMany({
    where: {
      targetEntity: PROGRESS_UPDATE_ENTITY,
      details: {
        path: ['projectId'],
        equals: projectId,
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  return updates.map((u) => ({
    id: u.id,
    createdAt: u.createdAt,
    updatedAt: u.createdAt,
    createdBy: u.adminId,
    workflowStatus: u.details?.workflowStatus || 'DRAFT',
    executionStatus: u.details?.executionStatus || 'NOT_STARTED',
    progressPercent: Number(u.details?.progressPercent || 0),
    actualStartDate: u.details?.actualStartDate || null,
    estimatedEndDate: u.details?.estimatedEndDate || null,
    internalComment: u.details?.internalComment || '',
    rejectionReason: u.details?.rejectionReason || null,
    reviewedBy: u.details?.reviewedBy || null,
    reviewedAt: u.details?.reviewedAt || null,
  }));
}

async function createProjectProgressUpdateDraft(ownerId, projectId, input) {
  const project = await prisma.project.findFirst({ where: { id: projectId, porteurId: ownerId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  if (!['FUNDED', 'ACTIVE', 'CLOSED'].includes(project.status)) {
    const err = new Error('Progress updates are allowed only after project acceptance/financing');
    err.statusCode = 400;
    throw err;
  }

  const created = await prisma.adminActionLog.create({
    data: {
      adminId: ownerId,
      actionType: 'OTHER',
      targetEntity: PROGRESS_UPDATE_ENTITY,
      targetId: projectId,
      details: {
        projectId,
        workflowStatus: 'DRAFT',
        executionStatus: input.executionStatus,
        progressPercent: input.progressPercent,
        actualStartDate: input.actualStartDate,
        estimatedEndDate: input.estimatedEndDate,
        internalComment: input.internalComment,
        rejectionReason: null,
        reviewedBy: null,
        reviewedAt: null,
      },
    },
  });

  return {
    id: created.id,
    workflowStatus: 'DRAFT',
  };
}

async function submitProjectProgressUpdate(ownerId, projectId, updateId) {
  const project = await prisma.project.findFirst({ where: { id: projectId, porteurId: ownerId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const update = await prisma.adminActionLog.findFirst({ where: { id: updateId, targetEntity: PROGRESS_UPDATE_ENTITY } });
  if (!update || update.details?.projectId !== projectId || update.adminId !== ownerId) {
    const err = new Error('Progress update not found');
    err.statusCode = 404;
    throw err;
  }

  const allowed = ['DRAFT', 'REJECTED'];
  if (!allowed.includes(update.details?.workflowStatus)) {
    const err = new Error('Only DRAFT or REJECTED updates can be submitted');
    err.statusCode = 400;
    throw err;
  }

  const updated = await prisma.adminActionLog.update({
    where: { id: updateId },
    data: {
      details: {
        ...update.details,
        workflowStatus: 'SUBMITTED',
        rejectionReason: null,
      },
    },
  });

  const admins = await prisma.user.findMany({
    where: {
      roles: {
        some: {
          role: { in: ['ADMIN_SUPER', 'ADMIN_COMPLIANCE'] },
        },
      },
    },
    select: { id: true },
  });

  await Promise.all(
    admins.map((admin) => notificationService.createNotification({
      userId: admin.id,
      type: 'IN_APP',
      title: 'Nouvelle mise a jour avancement a valider',
      message: `Le porteur a soumis une mise a jour d'avancement pour le projet "${project.title}".`,
    }))
  );

  return {
    id: updated.id,
    workflowStatus: 'SUBMITTED',
  };
}

async function listSubmittedProgressUpdatesForAdmin() {
  const updates = await prisma.adminActionLog.findMany({
    where: {
      targetEntity: PROGRESS_UPDATE_ENTITY,
      details: {
        path: ['workflowStatus'],
        equals: 'SUBMITTED',
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const projectIds = Array.from(new Set(updates.map((u) => u.details?.projectId).filter(Boolean)));
  const projects = await prisma.project.findMany({
    where: { id: { in: projectIds } },
    include: { porteur: true },
  });
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  return updates.map((u) => {
    const project = projectMap.get(u.details?.projectId);
    return {
      id: u.id,
      createdAt: u.createdAt,
      projectId: u.details?.projectId,
      projectTitle: project?.title || 'Projet',
      ownerId: project?.porteurId || null,
      ownerEmail: project?.porteur?.email || null,
      workflowStatus: u.details?.workflowStatus,
      executionStatus: u.details?.executionStatus,
      progressPercent: Number(u.details?.progressPercent || 0),
      actualStartDate: u.details?.actualStartDate || null,
      estimatedEndDate: u.details?.estimatedEndDate || null,
      internalComment: u.details?.internalComment || '',
    };
  });
}

async function approveProgressUpdateByAdmin(adminId, updateId) {
  const update = await prisma.adminActionLog.findFirst({ where: { id: updateId, targetEntity: PROGRESS_UPDATE_ENTITY } });
  if (!update) {
    const err = new Error('Progress update not found');
    err.statusCode = 404;
    throw err;
  }

  if (update.details?.workflowStatus !== 'SUBMITTED') {
    const err = new Error('Only SUBMITTED updates can be approved');
    err.statusCode = 400;
    throw err;
  }

  const saved = await prisma.adminActionLog.update({
    where: { id: updateId },
    data: {
      details: {
        ...update.details,
        workflowStatus: 'APPROVED',
        reviewedBy: adminId,
        reviewedAt: new Date().toISOString(),
        rejectionReason: null,
      },
    },
  });

  await notificationService.createNotification({
    userId: saved.adminId,
    type: 'IN_APP',
    title: 'Mise a jour avancement validee',
    message: 'Votre mise a jour d\'avancement a ete validee par un administrateur.',
  });

  return { id: saved.id, workflowStatus: 'APPROVED' };
}

async function rejectProgressUpdateByAdmin(adminId, updateId, reason) {
  const update = await prisma.adminActionLog.findFirst({ where: { id: updateId, targetEntity: PROGRESS_UPDATE_ENTITY } });
  if (!update) {
    const err = new Error('Progress update not found');
    err.statusCode = 404;
    throw err;
  }

  if (update.details?.workflowStatus !== 'SUBMITTED') {
    const err = new Error('Only SUBMITTED updates can be rejected');
    err.statusCode = 400;
    throw err;
  }

  const saved = await prisma.adminActionLog.update({
    where: { id: updateId },
    data: {
      details: {
        ...update.details,
        workflowStatus: 'REJECTED',
        reviewedBy: adminId,
        reviewedAt: new Date().toISOString(),
        rejectionReason: reason || null,
      },
    },
  });

  await notificationService.createNotification({
    userId: saved.adminId,
    type: 'IN_APP',
    title: 'Mise a jour avancement rejetee',
    message: `Votre mise a jour d\'avancement a ete rejetee.${reason ? ` Motif: ${reason}` : ''}`,
  });

  return { id: saved.id, workflowStatus: 'REJECTED' };
}

async function getArchivedProjects() {
  const projects = await prisma.project.findMany({
    where: { status: 'CLOSED' },
    include: { porteur: true },
    orderBy: { updatedAt: 'desc' },
  });

  // Serialize Decimal values
  return projects.map(serializeProject);
}

module.exports = {
  listProjects,
  listSpecialProjects,
  getProjectById,
  createProject,
  submitProject,
  approveProject,
  authorizeDisbursement,
  archiveProject,
  updateProjectImage,
  updateProjectStatus,
  listOwnerProjects,
  getOwnerProjectById,
  listProjectProgressUpdatesForOwner,
  createProjectProgressUpdateDraft,
  submitProjectProgressUpdate,
  listSubmittedProgressUpdatesForAdmin,
  approveProgressUpdateByAdmin,
  rejectProgressUpdateByAdmin,
  submitRateBid,
  getRateSummary,
  finalizeSpecialRate,
  getArchivedProjects,
};
