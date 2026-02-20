const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const reportService = require('../services/reportService');
const { prisma } = require('../prisma/client');

const router = express.Router();

router.get('/reports/summary', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const summary = await reportService.getAdminSummary();
  res.json(summary);
}));

router.get('/actions', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const actions = await prisma.adminActionLog.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(actions);
}));

module.exports = { adminRouter: router };
