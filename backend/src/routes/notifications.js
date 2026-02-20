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
router.post('/admin/create', authMiddleware, requireRoles('ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const { title, message, type, recipientEmails } = req.body;
  if (!title || !message || !type || !recipientEmails?.length) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const result = await notificationService.createNotificationsForEmails({
    title,
    message,
    type,
    recipientEmails: recipientEmails.map((email) => String(email).trim()).filter(Boolean),
    fallbackUserId: req.user.id,
  });

  res.status(201).json(result);
}));

router.post('/:id/read', authMiddleware, asyncHandler(async (req, res) => {
  await notificationService.markNotificationRead(req.params.id, req.user.id);
  res.json({ ok: true });
}));

// Admin delete notification
router.delete('/:id', authMiddleware, requireRoles('ADMIN_SUPER'), asyncHandler(async (req, res) => {
  await notificationService.deleteNotification(req.params.id);
  res.json({ ok: true });
}));

module.exports = { notificationRouter: router };
