const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const notificationService = require('../services/notificationService');

const router = express.Router();

router.get('/', authMiddleware, asyncHandler(async (req, res) => {
  const isAdmin = req.user?.roles?.some((r) => r.startsWith('ADMIN'));
  const notifications = isAdmin
    ? await notificationService.listAllNotifications()
    : await notificationService.listNotifications(req.user.id);
  res.json(notifications);
}));

// Admin create notification(s) for recipients
router.post('/admin/create', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const { title, message, type, recipientEmails, recipientType } = req.body;
  if (!title || !message || !type) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  let result;

  if (Array.isArray(recipientEmails) && recipientEmails.length > 0) {
    result = await notificationService.createNotificationsForEmails({
      title,
      message,
      type,
      recipientEmails: recipientEmails.map((email) => String(email).trim()).filter(Boolean),
      fallbackUserId: req.user.id,
    });
  } else if (recipientType) {
    result = await notificationService.createNotificationsForAudience({
      title,
      message,
      type,
      recipientType: String(recipientType).trim(),
    });
  } else {
    return res.status(400).json({ error: 'recipientEmails or recipientType is required' });
  }

  res.status(201).json(result);
}));

router.post('/:id/read', authMiddleware, asyncHandler(async (req, res) => {
  await notificationService.markNotificationRead(req.params.id, req.user.id);
  res.json({ ok: true });
}));

// Delete notification (owner or admin)
router.delete('/:id', authMiddleware, asyncHandler(async (req, res) => {
  const isAdmin = req.user?.roles?.some((r) => r.startsWith('ADMIN'));
  await notificationService.deleteNotification(req.params.id, req.user.id, isAdmin);
  res.json({ ok: true });
}));

module.exports = { notificationRouter: router };
