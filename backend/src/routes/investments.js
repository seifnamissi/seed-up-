const express = require('express');
const { z } = require('zod');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/asyncHandler');
const investmentService = require('../services/investmentService');

const router = express.Router();

const createInvestmentSchema = z.object({
  body: z.object({
    projectId: z.string().uuid(),
    amount: z.number().positive(),
  }),
});

router.get('/', authMiddleware, asyncHandler(async (req, res) => {
  const investments = await investmentService.listInvestments(req.user);
  res.json(investments);
}));

router.get('/:id', authMiddleware, asyncHandler(async (req, res) => {
  const investments = await investmentService.listInvestments(req.user);
  const investment = investments.find(i => i.id === req.params.id);
  if (!investment) {
    return res.status(404).json({ error: 'Investment not found' });
  }
  res.json(investment);
}));

router.post('/', authMiddleware, validate(createInvestmentSchema), asyncHandler(async (req, res) => {
  const { projectId, amount } = req.body;
  const investment = await investmentService.createInvestment({
    investorId: req.user.id,
    projectId,
    amount,
    paymentIntentId: null, // For now, no payment processing
  });
  res.status(201).json(investment);
}));

router.post('/:id/confirm', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const investment = await investmentService.confirmInvestmentByAdmin(req.params.id, req.user.id);
  if (!investment) return res.status(404).json({ error: 'Not found' });
  return res.json(investment);
}));

module.exports = { investmentRouter: router };
