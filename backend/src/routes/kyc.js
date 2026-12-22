const express = require('express');
const { z } = require('zod');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/asyncHandler');
const kycService = require('../services/kycService');
const { prisma } = require('../prisma/client');

const router = express.Router();

// Multer for KYC document uploads (images + PDF)
const kycUploadDir = process.env.VERCEL
  ? path.join(require('os').tmpdir(), 'seedup-kyc')
  : path.join(__dirname, '../../uploads/kyc');
try {
  if (!fs.existsSync(kycUploadDir)) fs.mkdirSync(kycUploadDir, { recursive: true });
} catch (error) {
  console.warn('KYC upload directory unavailable:', error.message);
}

const kycStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, kycUploadDir),
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, 'kyc-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const kycUpload = multer({
  storage: kycStorage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Seuls les images (JPG, PNG, WEBP) et PDF sont acceptés'));
  },
});

// Upload a single KYC document file → returns its URL
router.post('/upload', authMiddleware, kycUpload.single('document'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier reçu' });
  const url = `${process.env.BACKEND_URL || 'http://localhost:3000'}/uploads/kyc/${req.file.filename}`;
  res.json({
    url,
    fileName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
  });
}));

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
