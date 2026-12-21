const { prisma } = require('../prisma/client');
const { Prisma } = require('@prisma/client');
const notificationService = require('./notificationService');
const scoringService = require('./ScoringService');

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

function serializeReward(reward) {
  return {
    ...reward,
    minimumAmount: parseFloat(reward.minimumAmount.toString()),
  };
}

function calculateProjectProgress(project, contributorsCount) {
  const collected = parseFloat(project.amountCollected.toString());
  const target = parseFloat(project.fundingTarget.toString());
  const rawPercentage = target > 0 ? (collected / target) * 100 : 0;
  const percentageReached = Math.min(100, Math.round(rawPercentage * 100) / 100);
  const barFillPercentage = rawPercentage >= 99.5 ? 100 : Math.min(100, Math.floor(rawPercentage));
  const daysRemaining = project.endDate
    ? Math.max(0, Math.ceil((new Date(project.endDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : null;

  return {
    collected,
    target,
    percentageReached,
    barFillPercentage,
    contributorsCount,
    daysRemaining,
  };
}

async function buildProjectPublicSnapshot(projectId) {
  const [contributors, rewards] = await Promise.all([
    prisma.investment.findMany({
      where: { projectId, status: { in: ['PENDING', 'ACTIVE', 'REPAID', 'LATE'] } },
      distinct: ['investorId'],
      select: { investorId: true },
    }),
    prisma.projectReward.findMany({
      where: { projectId },
      orderBy: { minimumAmount: 'asc' },
    }),
  ]);

  return {
    contributorsCount: contributors.length,
    rewards: rewards.map(serializeReward),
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

async function listPublishedProgressUpdates(projectId) {
  const updates = await prisma.adminActionLog.findMany({
    where: {
      targetEntity: PROGRESS_UPDATE_ENTITY,
      AND: [
        {
          details: {
            path: ['projectId'],
            equals: projectId,
          },
        },
        {
          details: {
            path: ['workflowStatus'],
            equals: 'APPROVED',
          },
        },
      ],
    },
    orderBy: { createdAt: 'desc' },
  });

  return updates.map((u) => ({
    id: u.id,
    createdAt: u.createdAt,
    updatedAt: u.createdAt,
    createdBy: u.adminId,
    workflowStatus: u.details?.workflowStatus || 'APPROVED',
    executionStatus: u.details?.executionStatus || 'NOT_STARTED',
    progressPercent: Number(u.details?.progressPercent || 0),
    actualStartDate: u.details?.actualStartDate || null,
    estimatedEndDate: u.details?.estimatedEndDate || null,
    internalComment: u.details?.internalComment || '',
    rejectionReason: null,
    reviewedBy: u.details?.reviewedBy || null,
    reviewedAt: u.details?.reviewedAt || null,
  }));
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
      include: { porteur: true, documents: true },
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

  const { contributorsCount, rewards } = await buildProjectPublicSnapshot(project.id);
  const progressMetrics = calculateProjectProgress(project, contributorsCount);

  const publishedProgressUpdates = await listPublishedProgressUpdates(project.id);

  // Public projects: ACTIVE, FUNDED, CLOSED
  const isPublic = ['ACTIVE', 'FUNDED', 'CLOSED'].includes(project.status);
  const isAdmin = user?.roles?.some((r) => r.startsWith('ADMIN'));
  const isPorteur = user?.id && project.porteurId === user.id;

  if (isPublic || isAdmin || isPorteur) {
    const result = {
      ...serializeProject(project),
      investorCount: contributorsCount,
      progressMetrics,
      rewards,
      progressUpdates: publishedProgressUpdates,
    };

    // Add rejection reason only for porteur viewing their own rejected project
    if (isPorteur && project.status === 'REJECTED') {
      result.rejectionReason = await getProjectLatestRejectionReason(project.id);
    }

    return result;
  }

  return null;
}

async function getProjectProgress(projectId) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  const contributors = await prisma.investment.findMany({
    where: { projectId, status: { in: ['PENDING', 'ACTIVE', 'REPAID', 'LATE'] } },
    distinct: ['investorId'],
    select: { investorId: true },
  });

  return calculateProjectProgress(project, contributors.length);
}

async function listProjectRewards(projectId) {
  const rewards = await prisma.projectReward.findMany({
    where: { projectId },
    orderBy: { minimumAmount: 'asc' },
  });
  return rewards.map(serializeReward);
}

async function listProjectContributors(projectId) {
  const investments = await prisma.investment.findMany({
    where: { projectId, status: { in: ['PENDING', 'ACTIVE', 'REPAID', 'LATE'] } },
    include: {
      investor: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      reward: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return investments.map((inv) => ({
    id: inv.id,
    amount: parseFloat(inv.amount.toString()),
    createdAt: inv.createdAt,
    investor: {
      id: inv.investor.id,
      firstName: inv.investor.firstName,
      lastName: inv.investor.lastName,
      displayName: [inv.investor.firstName, inv.investor.lastName].filter(Boolean).join(' ').trim() || inv.investor.email,
    },
    reward: inv.reward ? serializeReward(inv.reward) : null,
  }));
}

async function listProjectComments(projectId) {
  const comments = await prisma.projectComment.findMany({
    where: {
      projectId,
      parentCommentId: null,
      isVisible: true,
    },
    include: {
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      replies: {
        where: { isVisible: true },
        include: {
          author: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const mapComment = (comment) => ({
    id: comment.id,
    projectId: comment.projectId,
    parentCommentId: comment.parentCommentId,
    content: comment.content,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    author: {
      id: comment.author.id,
      displayName: [comment.author.firstName, comment.author.lastName].filter(Boolean).join(' ').trim() || comment.author.email,
    },
    replies: Array.isArray(comment.replies)
      ? comment.replies.map((reply) => ({
          id: reply.id,
          projectId: reply.projectId,
          parentCommentId: reply.parentCommentId,
          content: reply.content,
          createdAt: reply.createdAt,
          updatedAt: reply.updatedAt,
          author: {
            id: reply.author.id,
            displayName: [reply.author.firstName, reply.author.lastName].filter(Boolean).join(' ').trim() || reply.author.email,
          },
        }))
      : [],
  });

  return comments.map(mapComment);
}

async function createProjectComment(projectId, authorId, input) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  if (project.status !== 'ACTIVE') {
    const err = new Error('Comments are only available for active projects');
    err.statusCode = 400;
    throw err;
  }

  const author = await prisma.user.findUnique({
    where: { id: authorId },
    select: { id: true, accountStatus: true, isCommentBlocked: true },
  });

  if (!author) {
    const err = new Error('Author not found');
    err.statusCode = 404;
    throw err;
  }

  if (author.accountStatus !== 'ACTIVE') {
    const err = new Error('Your account is not allowed to comment');
    err.statusCode = 403;
    throw err;
  }

  if (author.isCommentBlocked) {
    const err = new Error('You are temporarily blocked from posting comments');
    err.statusCode = 403;
    throw err;
  }

  if (input.parentCommentId) {
    const parent = await prisma.projectComment.findUnique({ where: { id: input.parentCommentId } });
    if (!parent || parent.projectId !== projectId) {
      const err = new Error('Parent comment not found for this project');
      err.statusCode = 400;
      throw err;
    }
  }

  const created = await prisma.projectComment.create({
    data: {
      projectId,
      authorId,
      content: input.content.trim(),
      parentCommentId: input.parentCommentId || null,
    },
    include: {
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  return {
    id: created.id,
    projectId: created.projectId,
    parentCommentId: created.parentCommentId,
    content: created.content,
    createdAt: created.createdAt,
    updatedAt: created.updatedAt,
    author: {
      id: created.author.id,
      displayName: [created.author.firstName, created.author.lastName].filter(Boolean).join(' ').trim() || created.author.email,
    },
    replies: [],
  };
}

async function updateProjectComment(commentId, authorId, input) {
  const comment = await prisma.projectComment.findUnique({
    where: { id: commentId },
    include: { author: true },
  });

  if (!comment) {
    const err = new Error('Comment not found');
    err.statusCode = 404;
    throw err;
  }

  // Allow author to edit or admin users
  const isAuthor = comment.authorId === authorId;
  if (!isAuthor) {
    const err = new Error('You can only edit your own comments');
    err.statusCode = 403;
    throw err;
  }

  const updated = await prisma.projectComment.update({
    where: { id: commentId },
    data: {
      content: input.content.trim(),
    },
    include: {
      author: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
      project: {
        select: {
          id: true,
          title: true,
        },
      },
      parentComment: true,
      replies: {
        include: {
          author: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
        },
      },
    },
  });

  return {
    id: updated.id,
    projectId: updated.projectId,
    parentCommentId: updated.parentCommentId,
    content: updated.content,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
    author: {
      id: updated.author.id,
      displayName: [updated.author.firstName, updated.author.lastName].filter(Boolean).join(' ').trim() || updated.author.email,
    },
    replies: updated.replies.map(r => ({
      id: r.id,
      content: r.content,
      author: {
        id: r.author.id,
        displayName: [r.author.firstName, r.author.lastName].filter(Boolean).join(' ').trim() || r.author.email,
      },
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    })),
  };
}

async function deleteProjectComment(commentId, authorId, userRoles = []) {
  const comment = await prisma.projectComment.findUnique({
    where: { id: commentId },
    include: { author: true },
  });

  if (!comment) {
    const err = new Error('Comment not found');
    err.statusCode = 404;
    throw err;
  }

  // Allow author to delete or admin users
  const isAuthor = comment.authorId === authorId;
  const isAdmin = userRoles.some(role => role.startsWith('ADMIN_'));
  
  if (!isAuthor && !isAdmin) {
    const err = new Error('You can only delete your own comments');
    err.statusCode = 403;
    throw err;
  }

  // Delete all replies first
  await prisma.projectComment.deleteMany({
    where: { parentCommentId: commentId },
  });

  // Delete the comment
  await prisma.projectComment.delete({
    where: { id: commentId },
  });

  return { success: true };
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
        status: input.status || 'DRAFT',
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

async function submitProject(id, userId, scoringInput = {}) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;
  if (project.porteurId !== userId) {
    const err = new Error('Only owner can submit');
    err.statusCode = 403;
    throw err;
  }

  const scoreResult = await scoringService.runScoring(id, scoringInput, { persist: true });
  if (scoreResult.verdict === 'ELIMINATED') {
    const err = new Error('Project eliminated by scoring engine');
    err.statusCode = 422;
    err.details = {
      verdict: scoreResult.verdict,
      score: scoreResult.score,
      redFlags: scoreResult.logs?.redFlags || [],
    };
    throw err;
  }

  const updated = await prisma.project.update({
    where: { id },
    data: { status: 'PENDING_APPROVAL' },
  });

  await notifyProjectStatusChange(updated, 'PENDING_APPROVAL');

  return {
    ...serializeProject(updated),
    score: scoreResult,
  };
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

async function updateProjectDetails(id, input, adminId) {
  const project = await prisma.project.findUnique({ where: { id } });
  if (!project) return null;

  ensureDecimalWithinRange('fundingTarget', input.fundingTarget, MAX_DECIMAL_14_2);
  ensureDecimalWithinRange('minimumInvestment', input.minimumInvestment, MAX_DECIMAL_14_2);
  ensureDecimalWithinRange('interestRate', input.interestRate, MAX_DECIMAL_5_2);
  ensureDecimalWithinRange('minRate', input.minRate, MAX_DECIMAL_5_2);
  ensureDecimalWithinRange('maxRate', input.maxRate, MAX_DECIMAL_5_2);

  const data = {};

  if (input.title !== undefined) data.title = input.title;
  if (input.description !== undefined) data.description = input.description;
  if (input.category !== undefined) data.category = input.category;
  if (input.location !== undefined) data.location = input.location;
  if (input.riskLevel !== undefined) data.riskLevel = input.riskLevel;
  if (input.durationMonths !== undefined) data.durationMonths = input.durationMonths;
  if (input.isSpecial !== undefined) data.isSpecial = Boolean(input.isSpecial);

  if (input.fundingTarget !== undefined) {
    data.fundingTarget = new Prisma.Decimal(input.fundingTarget);
  }

  if (input.minimumInvestment !== undefined) {
    data.minimumInvestment = new Prisma.Decimal(input.minimumInvestment);
  }

  if (input.interestRate !== undefined) {
    data.interestRate = input.interestRate === null ? null : new Prisma.Decimal(input.interestRate);
  }

  if (input.minRate !== undefined) {
    data.minRate = input.minRate === null ? null : new Prisma.Decimal(input.minRate);
  }

  if (input.maxRate !== undefined) {
    data.maxRate = input.maxRate === null ? null : new Prisma.Decimal(input.maxRate);
  }

  if (input.isSpecial === false) {
    data.minRate = null;
    data.maxRate = null;
  }

  const updated = await prisma.project.update({
    where: { id },
    data,
  });

  await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'OTHER',
      targetEntity: 'Project',
      targetId: id,
      details: {
        action: 'UPDATE_PROJECT_DETAILS',
        updatedFields: Object.keys(data),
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

async function listProjectProgressUpdatesForAdmin(projectId) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { porteur: true },
  });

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
    projectId,
    projectTitle: project.title,
    ownerId: project.porteurId,
    ownerEmail: project.porteur?.email || null,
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

async function publishProgressUpdateByAdmin(adminId, projectId, input) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { porteur: true },
  });

  if (!project) {
    const err = new Error('Project not found');
    err.statusCode = 404;
    throw err;
  }

  if (!['FUNDED', 'ACTIVE', 'CLOSED'].includes(project.status)) {
    const err = new Error('Progress updates can be published only after project acceptance/financing');
    err.statusCode = 400;
    throw err;
  }

  const nowIso = new Date().toISOString();
  const created = await prisma.adminActionLog.create({
    data: {
      adminId,
      actionType: 'OTHER',
      targetEntity: PROGRESS_UPDATE_ENTITY,
      targetId: projectId,
      details: {
        projectId,
        workflowStatus: 'APPROVED',
        executionStatus: input.executionStatus,
        progressPercent: input.progressPercent,
        actualStartDate: input.actualStartDate,
        estimatedEndDate: input.estimatedEndDate,
        internalComment: input.internalComment,
        rejectionReason: null,
        reviewedBy: adminId,
        reviewedAt: nowIso,
        publicationSource: 'ADMIN_DIRECT',
      },
    },
  });

  if (project.porteurId) {
    await notificationService.createNotification({
      userId: project.porteurId,
      type: 'IN_APP',
      title: 'Nouvelle mise a jour d\'avancement publiee',
      message: `Un administrateur a publie une mise a jour d'avancement pour votre projet \"${project.title}\".`,
    });
  }

  return {
    id: created.id,
    workflowStatus: 'APPROVED',
    publicationSource: 'ADMIN_DIRECT',
  };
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
  updateProjectDetails,
  updateProjectStatus,
  listOwnerProjects,
  getOwnerProjectById,
  listProjectProgressUpdatesForOwner,
  createProjectProgressUpdateDraft,
  submitProjectProgressUpdate,
  listSubmittedProgressUpdatesForAdmin,
  listProjectProgressUpdatesForAdmin,
  publishProgressUpdateByAdmin,
  approveProgressUpdateByAdmin,
  rejectProgressUpdateByAdmin,
  submitRateBid,
  getRateSummary,
  finalizeSpecialRate,
  getArchivedProjects,
  getProjectProgress,
  listProjectRewards,
  listProjectContributors,
  listProjectComments,
  createProjectComment,
  updateProjectComment,
  deleteProjectComment,
};
