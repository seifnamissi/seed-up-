const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const reportService = require('../services/reportService');
const { prisma } = require('../prisma/client');

const router = express.Router();

function formatCommentAuthor(user) {
  return [user?.firstName, user?.lastName].filter(Boolean).join(' ').trim() || user?.email || 'Utilisateur supprimé';
}

function parseBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') {
    const lowered = value.trim().toLowerCase();
    if (lowered === 'true') return true;
    if (lowered === 'false') return false;
  }
  return undefined;
}

async function createUserNotification(tx, userId, title, message, type = 'IN_APP') {
  if (!userId || !title || !message) return;
  await tx.notification.create({
    data: {
      userId,
      type,
      title: title.slice(0, 120),
      message: message.slice(0, 2000),
    },
  });
}

router.get('/reports/summary', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const summary = await reportService.getAdminSummary();
  res.json(summary);
}));

router.get('/actions', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const actions = await prisma.adminActionLog.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(actions);
}));

router.get('/comments', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const projectId = typeof req.query.projectId === 'string' ? req.query.projectId.trim() : '';
  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

  const where = {};
  if (projectId) where.projectId = projectId;
  if (search) {
    where.OR = [
      { content: { contains: search, mode: 'insensitive' } },
      { author: { email: { contains: search, mode: 'insensitive' } } },
      { project: { title: { contains: search, mode: 'insensitive' } } },
    ];
  }

  const comments = await prisma.projectComment.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      project: { select: { id: true, title: true, status: true } },
      author: { select: { id: true, firstName: true, lastName: true, email: true, accountStatus: true, isCommentBlocked: true } },
      parentComment: { select: { id: true, content: true } },
      replies: { select: { id: true } },
    },
  });

  res.json(comments.map((comment) => ({
    id: comment.id,
    projectId: comment.projectId,
    project: comment.project,
    parentCommentId: comment.parentCommentId,
    parentComment: comment.parentComment,
    content: comment.content,
    isVisible: comment.isVisible,
    repliesCount: comment.replies.length,
    createdAt: comment.createdAt,
    updatedAt: comment.updatedAt,
    author: {
      id: comment.author.id,
      email: comment.author.email,
      displayName: formatCommentAuthor(comment.author),
      accountStatus: comment.author.accountStatus,
      isCommentBlocked: comment.author.isCommentBlocked,
    },
  })));
}));

router.patch('/comments/:id/visibility', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const isVisible = parseBoolean(req.body?.isVisible);
  const notifyAuthor = parseBoolean(req.body?.notifyAuthor) ?? false;
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

  if (typeof isVisible !== 'boolean') {
    return res.status(400).json({ error: 'isVisible must be a boolean' });
  }

  const comment = await prisma.projectComment.findUnique({
    where: { id: req.params.id },
    include: {
      project: { select: { id: true, title: true } },
      author: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
  });

  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.projectComment.update({
      where: { id: comment.id },
      data: { isVisible },
    });

    await tx.adminActionLog.create({
      data: {
        adminId: req.user.id,
        actionType: 'OTHER',
        targetEntity: 'ProjectComment',
        targetId: comment.id,
        details: {
          action: isVisible ? 'SHOW_COMMENT' : 'HIDE_COMMENT',
          projectId: comment.projectId,
          projectTitle: comment.project.title,
          authorId: comment.authorId,
          authorEmail: comment.author.email,
          reason: reason || null,
          notifyAuthor,
        },
      },
    });

    if (notifyAuthor) {
      await createUserNotification(
        tx,
        comment.authorId,
        isVisible ? 'Votre commentaire est de nouveau visible' : 'Votre commentaire a ete masque',
        isVisible
          ? `Votre commentaire sur le projet "${comment.project.title}" est a nouveau visible.`
          : `Votre commentaire sur le projet "${comment.project.title}" a ete masque.${reason ? ` Motif: ${reason}` : ''}`,
      );
    }

    return result;
  });

  res.json({ success: true, comment: updated });
}));

router.post('/comments/users/:userId/block', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  const notifyUser = parseBoolean(req.body?.notifyUser) ?? true;
  const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';

  const user = await prisma.user.findUnique({
    where: { id: req.params.userId },
    select: { id: true, email: true, firstName: true, lastName: true, isCommentBlocked: true },
  });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const updatedUser = await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: user.id },
      data: { isCommentBlocked: true },
      select: { id: true, email: true, firstName: true, lastName: true, isCommentBlocked: true },
    });

    await tx.adminActionLog.create({
      data: {
        adminId: req.user.id,
        actionType: 'OTHER',
        targetEntity: 'User',
        targetId: user.id,
        details: {
          action: 'BLOCK_USER_COMMENTING',
          email: user.email,
          reason: reason || null,
          notifyUser,
        },
      },
    });

    if (notifyUser) {
      await createUserNotification(
        tx,
        user.id,
        'Publication de commentaires restreinte',
        `Votre possibilite de publier des commentaires a ete temporairement desactivee.${reason ? ` Motif: ${reason}` : ''}`,
      );
    }

    return updated;
  });

  res.json({ success: true, user: updatedUser });
}));

router.post('/comments/users/:userId/unblock', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  const notifyUser = parseBoolean(req.body?.notifyUser) ?? true;

  const user = await prisma.user.findUnique({
    where: { id: req.params.userId },
    select: { id: true, email: true, firstName: true, lastName: true, isCommentBlocked: true },
  });
  if (!user) return res.status(404).json({ error: 'User not found' });

  const updatedUser = await prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: user.id },
      data: { isCommentBlocked: false },
      select: { id: true, email: true, firstName: true, lastName: true, isCommentBlocked: true },
    });

    await tx.adminActionLog.create({
      data: {
        adminId: req.user.id,
        actionType: 'OTHER',
        targetEntity: 'User',
        targetId: user.id,
        details: {
          action: 'UNBLOCK_USER_COMMENTING',
          email: user.email,
          notifyUser,
        },
      },
    });

    if (notifyUser) {
      await createUserNotification(
        tx,
        user.id,
        'Publication de commentaires reactivee',
        'Vous pouvez de nouveau publier des commentaires sur les projets.',
      );
    }

    return updated;
  });

  res.json({ success: true, user: updatedUser });
}));

router.delete('/comments/:id', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const comment = await prisma.projectComment.findUnique({
    where: { id: req.params.id },
    include: {
      project: { select: { id: true, title: true } },
      author: { select: { id: true, email: true, firstName: true, lastName: true } },
    },
  });

  if (!comment) return res.status(404).json({ error: 'Comment not found' });

  await prisma.$transaction(async (tx) => {
    await tx.projectComment.delete({ where: { id: comment.id } });
    await tx.adminActionLog.create({
      data: {
        adminId: req.user.id,
        actionType: 'OTHER',
        targetEntity: 'ProjectComment',
        targetId: comment.id,
        details: {
          action: 'DELETE_COMMENT',
          projectId: comment.projectId,
          projectTitle: comment.project.title,
          authorId: comment.authorId,
          authorEmail: comment.author.email,
          content: comment.content.slice(0, 500),
        },
      },
    });
  });

  res.json({ success: true });
}));

// List all KYC profiles (optionally filtered by status)
router.get('/kyc', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  const { status } = req.query;
  const where = status ? { status: status.toUpperCase() } : {};
  const profiles = await prisma.kycProfile.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      documents: true,
      user: { select: { id: true, firstName: true, lastName: true, email: true } },
    },
  });
  res.json(profiles);
}));

router.get('/account-deletion-requests', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const status = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : undefined;

  const where = status && ['PENDING', 'APPROVED', 'REJECTED'].includes(status)
    ? { status }
    : {};

  const requests = await prisma.accountDeletionRequest.findMany({
    where,
    orderBy: { requestedAt: 'desc' },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          accountStatus: true,
          createdAt: true,
        },
      },
    },
  });

  res.json(requests);
}));

router.post('/account-deletion-requests/:id/approve', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const requestId = req.params.id;

  const request = await prisma.accountDeletionRequest.findUnique({
    where: { id: requestId },
    include: { user: true },
  });

  if (!request) return res.status(404).json({ error: 'Deletion request not found' });
  if (request.status !== 'PENDING') return res.status(400).json({ error: 'Deletion request has already been processed' });

  const updated = await prisma.$transaction(async (tx) => {
    const approved = await tx.accountDeletionRequest.update({
      where: { id: requestId },
      data: {
        status: 'APPROVED',
        processedAt: new Date(),
        processedBy: req.user.id,
        adminComment: typeof req.body?.comment === 'string' ? req.body.comment.trim() : null,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            accountStatus: true,
            createdAt: true,
          },
        },
      },
    });

    await tx.user.update({
      where: { id: request.userId },
      data: { accountStatus: 'DELETED' },
    });

    await tx.adminActionLog.create({
      data: {
        adminId: req.user.id,
        actionType: 'ACCOUNT_DELETE_APPROVE',
        targetEntity: 'User',
        targetId: request.userId,
        details: {
          requestId,
          reason: request.reason,
          comment: typeof req.body?.comment === 'string' ? req.body.comment.trim() : null,
        },
      },
    });

    return approved;
  });

  res.json(updated);
}));

router.post('/account-deletion-requests/:id/reject', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const requestId = req.params.id;
  const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';

  const request = await prisma.accountDeletionRequest.findUnique({ where: { id: requestId } });
  if (!request) return res.status(404).json({ error: 'Deletion request not found' });
  if (request.status !== 'PENDING') return res.status(400).json({ error: 'Deletion request has already been processed' });

  const updated = await prisma.$transaction(async (tx) => {
    const rejected = await tx.accountDeletionRequest.update({
      where: { id: requestId },
      data: {
        status: 'REJECTED',
        processedAt: new Date(),
        processedBy: req.user.id,
        adminComment: comment || null,
      },
      include: {
        user: {
          select: {
            id: true,
            email: true,
            firstName: true,
            lastName: true,
            phone: true,
            accountStatus: true,
            createdAt: true,
          },
        },
      },
    });

    await tx.adminActionLog.create({
      data: {
        adminId: req.user.id,
        actionType: 'ACCOUNT_DELETE_REJECT',
        targetEntity: 'User',
        targetId: request.userId,
        details: {
          requestId,
          reason: request.reason,
          comment: comment || null,
        },
      },
    });

    return rejected;
  });

  res.json(updated);
}));

module.exports = { adminRouter: router };
