const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { asyncHandler } = require('../utils/asyncHandler');
const investmentService = require('../services/investmentService');

const router = express.Router();

router.get('/', authMiddleware, asyncHandler(async (req, res) => {
  const investments = await investmentService.listInvestments(req.user);
  res.json(investments);
}));

router.post('/:id/confirm', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const investment = await investmentService.confirmInvestmentByAdmin(req.params.id, req.user.id);
  if (!investment) return res.status(404).json({ error: 'Not found' });
  return res.json(investment);
}));

module.exports = { investmentRouter: router };
