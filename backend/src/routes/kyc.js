const express = require('express');
const { z } = require('zod');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/asyncHandler');
const kycService = require('../services/kycService');
const { prisma } = require('../prisma/client');

const router = express.Router();

const submitKycSchema = z.object({
  body: z.object({
    documents: z.array(z.object({
      type: z.enum(['IDENTITY', 'ADDRESS', 'SELFIE', 'OTHER']),
      url: z.string().url(),
      fileName: z.string().min(1),
      mimeType: z.string().min(1),
      size: z.number().positive(),
    })).min(1),
  }),
});

router.get('/me', authMiddleware, asyncHandler(async (req, res) => {
  const profile = await prisma.kycProfile.findUnique({
    where: { userId: req.user.id },
    include: { documents: true },
  });
  res.json(profile);
}));

router.post('/', authMiddleware, validate(submitKycSchema), asyncHandler(async (req, res) => {
  const profile = await kycService.submitKyc({
    userId: req.user.id,
    documents: req.validated.body.documents,
  });
  res.status(201).json(profile);
}));

router.post('/:userId/approve', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  const profile = await kycService.approveKyc(req.params.userId, req.user.id);
  res.json(profile);
}));

router.post('/:userId/reject', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  const profile = await kycService.rejectKyc(req.params.userId, req.user.id, req.body?.reason);
  res.json(profile);
}));

module.exports = { kycRouter: router };
