const express = require('express');
const { z } = require('zod');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { authMiddleware, optionalAuthMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { requireKycApproved } = require('../middleware/kyc');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/asyncHandler');
const projectService = require('../services/projectService');
const scoringService = require('../services/ScoringService');

const router = express.Router();

const projectDocumentsUploadDir = process.env.VERCEL
  ? path.join(require('os').tmpdir(), 'seedup-project-documents')
  : path.join(__dirname, '../../uploads/project-documents');
try {
  if (!fs.existsSync(projectDocumentsUploadDir)) fs.mkdirSync(projectDocumentsUploadDir, { recursive: true });
} catch (error) {
  console.warn('Upload directory unavailable:', error.message);
}

const projectDocumentUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, projectDocumentsUploadDir),
    filename: (_req, file, cb) => {
      const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
      cb(null, 'project-doc-' + uniqueSuffix + path.extname(file.originalname));
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
    if (allowed.includes(file.mimetype)) cb(null, true);
    else cb(new Error('Seuls les images (JPG, PNG, WEBP) et PDF sont acceptes'));
  },
});

const projectDocumentTypeSchema = z.enum(['BUSINESS_PLAN', 'FINANCIALS', 'LICENSES', 'GUARANTEES', 'OTHER']);
const MAX_PROJECT_FUNDING_TARGET = 2_000_000;
const MAX_INVESTOR_AMOUNT = 10_000;

const createProjectDocumentPayloadSchema = z.object({
  type: projectDocumentTypeSchema,
  url: z.string().min(1),
  fileName: z.string().min(1),
  mimeType: z.string().min(1),
  size: z.number().int().positive(),
});

const createProjectSchema = z.object({
  body: z.object({
    title: z.string().min(2),
    description: z.string().min(3),
    category: z.string().optional(),
    location: z.string().optional(),
    imageUrl: z.string().optional(),
    fundingTarget: z.coerce.number().positive().max(MAX_PROJECT_FUNDING_TARGET),
    minimumInvestment: z.coerce.number().positive().max(MAX_INVESTOR_AMOUNT),
    interestRate: z.coerce.number().positive().max(999.99).optional(),
    durationMonths: z.coerce.number().int().positive().optional(),
    riskLevel: z.enum(['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH']).default('MODERATE'),
    isSpecial: z
      .union([z.boolean(), z.string()])
      .transform((value) => (typeof value === 'boolean' ? value : value === 'true'))
      .optional(),
    minRate: z.coerce.number().positive().max(999.99).optional(),
    maxRate: z.coerce.number().positive().max(999.99).optional(),
    documents: z.string().optional(),
  }).superRefine((data, ctx) => {
    if (data.minimumInvestment > data.fundingTarget) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minimumInvestment'],
        message: 'minimumInvestment cannot exceed fundingTarget',
      });
    }

    if (typeof data.minRate === 'number' && typeof data.maxRate === 'number' && data.minRate > data.maxRate) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minRate'],
        message: 'minRate cannot exceed maxRate',
      });
    }
  }),
});

const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'FUNDED', 'CLOSED', 'REJECTED']),
    force: z.boolean().optional(),
    reason: z.string().max(1000).optional(),
  }),
});

const updateProjectDetailsSchema = z.object({
  body: z.object({
    title: z.string().min(2).optional(),
    description: z.string().min(3).optional(),
    category: z.string().nullable().optional(),
    location: z.string().nullable().optional(),
    fundingTarget: z.coerce.number().positive().max(MAX_PROJECT_FUNDING_TARGET).optional(),
    minimumInvestment: z.coerce.number().positive().max(MAX_INVESTOR_AMOUNT).optional(),
    interestRate: z.coerce.number().positive().max(999.99).nullable().optional(),
    durationMonths: z.coerce.number().int().positive().nullable().optional(),
    riskLevel: z.enum(['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH']).nullable().optional(),
    isSpecial: z.boolean().optional(),
    minRate: z.coerce.number().positive().max(999.99).nullable().optional(),
    maxRate: z.coerce.number().positive().max(999.99).nullable().optional(),
  }).superRefine((data, ctx) => {
    if (
      typeof data.fundingTarget === 'number' &&
      typeof data.minimumInvestment === 'number' &&
      data.minimumInvestment > data.fundingTarget
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minimumInvestment'],
        message: 'minimumInvestment cannot exceed fundingTarget',
      });
    }

    if (
      typeof data.minRate === 'number' &&
      typeof data.maxRate === 'number' &&
      data.minRate > data.maxRate
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['minRate'],
        message: 'minRate cannot exceed maxRate',
      });
    }
  }),
});

const projectProgressDraftSchema = z.object({
  body: z.object({
    executionStatus: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'BLOCKED']),
    progressPercent: z.number().min(0).max(100),
    actualStartDate: z.union([
      z.string().datetime(),
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    ]).optional().nullable(),
    estimatedEndDate: z.union([
      z.string().datetime(),
      z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    ]).optional().nullable(),
    internalComment: z.string().max(4000).optional().default(''),
  }),
});

const rejectProgressSchema = z.object({
  body: z.object({
    reason: z.string().max(1000).optional(),
  }),
});

const scoringInputSchema = z.object({
  body: z.object({
    entityType: z.enum(['PERSONNE_PHYSIQUE', 'PERSONNE_MORALE']).default('PERSONNE_MORALE'),
    ca_n_1: z.coerce.number().nonnegative(),
    ca_dernier_trimestre: z.coerce.number().nonnegative(),
    dettes_contractees: z.coerce.number().nonnegative(),
    fonds_propres_totaux: z.coerce.number().nonnegative(),
    marge_brute: z.coerce.number(),
    marge_nette: z.coerce.number(),
    compte_client: z.coerce.number().nonnegative(),
    stocks: z.coerce.number().nonnegative(),
    dettes_fournisseurs: z.coerce.number().nonnegative(),
    immobilisations_nettes: z.coerce.number().nonnegative(),
    resultat_net: z.coerce.number(),
    nb_salaries: z.coerce.number().int().nonnegative(),
    frais_personnel: z.coerce.number().nonnegative(),
    total_bilan: z.coerce.number().nonnegative(),
    tresorerie_nette: z.coerce.number().nonnegative(),
    dettes_financieres: z.coerce.number().nonnegative(),
  }).superRefine((data, ctx) => {
    if (data.ca_n_1 <= 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['ca_n_1'],
        message: 'ca_n_1 must be greater than 0',
      });
    }

    const expectedBilan = Number(data.fonds_propres_totaux || 0) + Number(data.dettes_contractees || 0) + Number(data.dettes_financieres || 0);
    const tolerance = Math.max(1, Number(data.total_bilan || 0) * 0.05);
    if (Math.abs(Number(data.total_bilan || 0) - expectedBilan) > tolerance) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['total_bilan'],
        message: 'total_bilan is inconsistent with fonds_propres_totaux + dettes',
      });
    }
  }),
});

const createCommentSchema = z.object({
  body: z.object({
    content: z.string().min(2).max(2000),
    parentCommentId: z.string().uuid().optional(),
  }),
});

const updateCommentSchema = z.object({
  body: z.object({
    content: z.string().min(2).max(2000),
  }),
});

// Owner routes: my projects and progress workflow
router.get('/mine', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const projects = await projectService.listOwnerProjects(req.user.id);
  res.json(projects);
}));

router.get('/mine/:id', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const project = await projectService.getOwnerProjectById(req.user.id, req.params.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  res.json(project);
}));

router.get('/mine/:id/progress-updates', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const updates = await projectService.listProjectProgressUpdatesForOwner(req.user.id, req.params.id);
  res.json(updates);
}));

router.post('/mine/:id/progress-updates', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), validate(projectProgressDraftSchema), asyncHandler(async (req, res) => {
  const draft = await projectService.createProjectProgressUpdateDraft(req.user.id, req.params.id, req.validated.body);
  res.status(201).json(draft);
}));

router.post('/mine/:id/progress-updates/:updateId/submit', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const result = await projectService.submitProjectProgressUpdate(req.user.id, req.params.id, req.params.updateId);
  res.json(result);
}));

// Admin workflow for owner progress updates
router.get('/admin/projects/:projectId/progress-updates', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const updates = await projectService.listProjectProgressUpdatesForAdmin(req.params.projectId);
  res.json(updates);
}));

router.post('/admin/projects/:projectId/progress-updates/publish', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), validate(projectProgressDraftSchema), asyncHandler(async (req, res) => {
  const published = await projectService.publishProgressUpdateByAdmin(req.user.id, req.params.projectId, req.validated.body);
  res.status(201).json(published);
}));

router.get('/admin/progress-updates/submitted', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (_req, res) => {
  const updates = await projectService.listSubmittedProgressUpdatesForAdmin();
  res.json(updates);
}));

router.post('/admin/progress-updates/:updateId/approve', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  const approved = await projectService.approveProgressUpdateByAdmin(req.user.id, req.params.updateId);
  res.json(approved);
}));

router.post('/admin/progress-updates/:updateId/reject', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), validate(rejectProgressSchema), asyncHandler(async (req, res) => {
  const rejected = await projectService.rejectProgressUpdateByAdmin(req.user.id, req.params.updateId, req.validated.body.reason);
  res.json(rejected);
}));

router.post('/upload-document', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), projectDocumentUpload.single('document'), asyncHandler(async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Aucun fichier recu' });

  const url = `${process.env.BACKEND_URL || 'http://localhost:3000'}/uploads/project-documents/${req.file.filename}`;
  res.json({
    url,
    fileName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
  });
}));

// Public route to list ACTIVE projects (for mobile app)
// Uses optional auth - if authenticated, returns all projects; otherwise only ACTIVE
router.get('/', optionalAuthMiddleware, asyncHandler(async (req, res) => {
  const projects = await projectService.listProjects(req.user, req.query.status);
  res.json(projects);
}));

// Get archived projects (history) - MUST be before /:id route
router.get('/archived/list', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  const projects = await projectService.getArchivedProjects();
  res.json(projects);
}));

// Get liked projects for current user
router.get('/likes/user', authMiddleware, asyncHandler(async (req, res) => {
  const { prisma } = require('../prisma/client');

  const likes = await prisma.projectLike.findMany({
    where: {
      userId: req.user.id,
    },
    include: {
      project: true,
    },
  });

  res.json(likes.map(like => ({
    ...like.project,
    fundingTarget: parseFloat(like.project.fundingTarget.toString()),
    minimumInvestment: parseFloat(like.project.minimumInvestment.toString()),
    amountCollected: parseFloat(like.project.amountCollected.toString()),
    interestRate: like.project.interestRate ? parseFloat(like.project.interestRate.toString()) : null,
    minRate: like.project.minRate ? parseFloat(like.project.minRate.toString()) : null,
    maxRate: like.project.maxRate ? parseFloat(like.project.maxRate.toString()) : null,
  })));
}));

// List special projects (rate bidding)
router.get('/special', optionalAuthMiddleware, asyncHandler(async (req, res) => {
  const projects = await projectService.listSpecialProjects(req.user, req.query.status);
  res.json(projects);
}));

router.get('/:id/progress', optionalAuthMiddleware, asyncHandler(async (req, res) => {
  const progress = await projectService.getProjectProgress(req.params.id);
  res.json(progress);
}));

router.get('/:id/rewards', optionalAuthMiddleware, asyncHandler(async (req, res) => {
  const rewards = await projectService.listProjectRewards(req.params.id);
  res.json(rewards);
}));

router.get('/:id/contributors', optionalAuthMiddleware, asyncHandler(async (req, res) => {
  const contributors = await projectService.listProjectContributors(req.params.id);
  res.json(contributors);
}));

router.get('/:id/comments', optionalAuthMiddleware, asyncHandler(async (req, res) => {
  const comments = await projectService.listProjectComments(req.params.id);
  res.json(comments);
}));

router.post('/:id/comments', authMiddleware, validate(createCommentSchema), asyncHandler(async (req, res) => {
  const comment = await projectService.createProjectComment(req.params.id, req.user.id, req.validated.body);
  res.status(201).json(comment);
}));

router.put('/:id/comments/:commentId', authMiddleware, validate(updateCommentSchema), asyncHandler(async (req, res) => {
  const comment = await projectService.updateProjectComment(req.params.commentId, req.user.id, req.validated.body);
  res.json(comment);
}));

router.delete('/:id/comments/:commentId', authMiddleware, asyncHandler(async (req, res) => {
  await projectService.deleteProjectComment(req.params.commentId, req.user.id, req.user.roles);
  res.json({ success: true, message: 'Comment deleted' });
}));

// Like/favorite a project
router.post('/:id/like', authMiddleware, asyncHandler(async (req, res) => {
  const { prisma } = require('../prisma/client');
  
  // Check if project exists
  const project = await prisma.project.findUnique({
    where: { id: req.params.id },
  });
  
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }

  // Create a like record (upsert to avoid duplicates)
  const like = await prisma.projectLike.upsert({
    where: {
      userId_projectId: {
        userId: req.user.id,
        projectId: req.params.id,
      },
    },
    update: {},
    create: {
      userId: req.user.id,
      projectId: req.params.id,
    },
  });

  res.json({ message: 'Project liked successfully', like });
}));

// Unlike a project
router.delete('/:id/like', authMiddleware, asyncHandler(async (req, res) => {
  const { prisma } = require('../prisma/client');

  // Delete the like record
  const like = await prisma.projectLike.deleteMany({
    where: {
      userId: req.user.id,
      projectId: req.params.id,
    },
  });

  res.json({ message: 'Project unliked successfully', deletedCount: like.count });
}));

router.get('/:id', optionalAuthMiddleware, asyncHandler(async (req, res) => {
  const project = await projectService.getProjectById(req.params.id, req.user);
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json(project);
}));

router.get('/:id/score', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const score = await scoringService.getProjectScoreById(req.params.id, req.user);
  if (!score) return res.status(404).json({ error: 'Score not found' });
  return res.json(score);
}));

router.post('/:id/score/preview', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), validate(scoringInputSchema), asyncHandler(async (req, res) => {
  const project = await projectService.getProjectById(req.params.id, req.user);
  if (!project) return res.status(404).json({ error: 'Not found' });

  const result = await scoringService.runScoring(req.params.id, req.validated.body, { persist: false });
  return res.json(result);
}));

// Submit a rate for a special project (investors only)
router.post('/:id/rates', authMiddleware, requireRoles('INVESTOR', 'ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const { rate } = req.body;
  if (rate === undefined || rate === null) {
    return res.status(400).json({ error: 'Rate is required' });
  }
  const rateValue = parseFloat(rate);
  if (Number.isNaN(rateValue)) {
    return res.status(400).json({ error: 'Invalid rate' });
  }
  const bid = await projectService.submitRateBid(req.params.id, req.user.id, rateValue);
  return res.status(201).json(bid);
}));

// Admin summary of rate bids
router.get('/:id/rates/summary', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const summary = await projectService.getRateSummary(req.params.id);
  res.json(summary);
}));

// Admin finalize rate and convert to normal project
router.post('/:id/rates/finalize', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const { finalRate } = req.body;
  if (finalRate === undefined || finalRate === null) {
    return res.status(400).json({ error: 'Final rate is required' });
  }
  const rateValue = parseFloat(finalRate);
  if (Number.isNaN(rateValue)) {
    return res.status(400).json({ error: 'Invalid final rate' });
  }
  const updated = await projectService.finalizeSpecialRate(req.params.id, rateValue, req.user.id);
  return res.json(updated);
}));

router.post('/', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), requireKycApproved, validate(createProjectSchema), asyncHandler(async (req, res) => {
  const imageUrl = req.file ? `/uploads/${req.file.filename}` : req.validated.body.imageUrl;

  if (!imageUrl) {
    return res.status(400).json({ error: 'Project image is required' });
  }

  let documents = [];
  if (req.validated.body.documents) {
    try {
      const parsed = JSON.parse(req.validated.body.documents);
      const parsedValidation = z.array(createProjectDocumentPayloadSchema).safeParse(parsed);
      if (!parsedValidation.success) {
        return res.status(400).json({ error: 'Documents invalides' });
      }
      documents = parsedValidation.data;
    } catch (_err) {
      return res.status(400).json({ error: 'Format de documents invalide' });
    }
  }

  const project = await projectService.createProject({
    ...req.validated.body,
    imageUrl,
    documents,
  }, req.user.id);
  res.status(201).json(project);
}));

// Admin endpoint to create projects
router.post('/admin/create', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  // Admin can create projects without KYC requirement
  console.log('Creating project - file present:', !!req.file);
  console.log('Request body keys:', Object.keys(req.body));
  console.log('File details:', req.file ? { fieldname: req.file.fieldname, filename: req.file.filename, size: req.file.size, path: req.file.path } : null);
  
  const { 
    title, 
    description, 
    category, 
    location, 
    goalAmount, 
    estimatedReturn, 
    duration, 
    minimumInvestment, 
    ownerName, 
    ownerCin, 
    ownerBio, 
    risks,
    riskLevel
  } = req.body;
  
  if (!title || !description || !goalAmount) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Check if image file was uploaded
  if (!req.file) {
    return res.status(400).json({ error: 'Project image is required' });
  }

  // Generate image URL from uploaded file
  const imageUrl = `/uploads/${req.file.filename}`;
  console.log('Generated image URL:', imageUrl);

  // Validate and convert numbers
  const interestRate = estimatedReturn 
    ? Math.min(parseFloat(estimatedReturn), 99.99) // Cap at 99.99% (Decimal(5,2) max)
    : null;

  const project = await projectService.createProject({
    title,
    description,
    category,
    location: location || undefined,
    fundingTarget: parseFloat(goalAmount),
    minimumInvestment: parseFloat(minimumInvestment) || 0,
    durationMonths: duration ? parseInt(duration) : null,
    interestRate: interestRate,
    riskLevel: riskLevel || 'MODERATE',
    imageUrl: imageUrl,
  }, req.user.id);
  
  console.log('Project created with imageUrl:', project.imageUrl);
  
  // Serialize Prisma Decimal values to numbers
  const serializedProject = {
    ...project,
    fundingTarget: parseFloat(project.fundingTarget.toString()),
    minimumInvestment: parseFloat(project.minimumInvestment.toString()),
    interestRate: project.interestRate ? parseFloat(project.interestRate.toString()) : null,
    amountCollected: parseFloat(project.amountCollected.toString()),
  };
  
  res.status(201).json(serializedProject);
}));

// Admin endpoint to create special projects (rate bidding)
router.post('/admin/special/create', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  console.log('Creating special project - file present:', !!req.file);
  console.log('Request body keys:', Object.keys(req.body));

  const {
    title,
    description,
    category,
    location,
    goalAmount,
    duration,
    minimumInvestment,
    ownerName,
    ownerCin,
    ownerBio,
    risks,
    riskLevel,
    minRate,
    maxRate,
  } = req.body;

  if (!title || !description || !goalAmount || minRate === undefined || maxRate === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  if (!req.file) {
    return res.status(400).json({ error: 'Project image is required' });
  }

  const minRateValue = parseFloat(minRate);
  const maxRateValue = parseFloat(maxRate);
  if (Number.isNaN(minRateValue) || Number.isNaN(maxRateValue)) {
    return res.status(400).json({ error: 'Invalid rate range' });
  }

  if (minRateValue > maxRateValue) {
    return res.status(400).json({ error: 'Minimum rate cannot exceed maximum rate' });
  }

  const imageUrl = `/uploads/${req.file.filename}`;

  const project = await projectService.createProject({
    title,
    description,
    category,
    location: location || undefined,
    fundingTarget: parseFloat(goalAmount),
    minimumInvestment: parseFloat(minimumInvestment) || 0,
    durationMonths: duration ? parseInt(duration) : null,
    riskLevel: riskLevel || 'MODERATE',
    imageUrl: imageUrl,
    isSpecial: true,
    minRate: minRateValue,
    maxRate: maxRateValue,
    status: 'ACTIVE',
  }, req.user.id);

  res.status(201).json(project);
}));

router.post('/:id/submit', authMiddleware, requireRoles('PORTEUR', 'INVESTOR', 'ADMIN_SUPER'), requireKycApproved, validate(scoringInputSchema), asyncHandler(async (req, res) => {
  const project = await projectService.submitProject(req.params.id, req.user.id, req.validated.body);
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json(project);
}));

router.post('/:id/approve', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const project = await projectService.approveProject(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json(project);
}));

router.post('/:id/authorize-disburse', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_FINANCIAL'), asyncHandler(async (req, res) => {
  const project = await projectService.authorizeDisbursement(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json(project);
}));

router.patch('/:id/status', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL'), validate(updateStatusSchema), asyncHandler(async (req, res) => {
  const project = await projectService.updateProjectStatus(
    req.params.id,
    req.validated.body.status,
    req.user.id,
    req.validated.body.force,
    req.validated.body.reason
  );
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json(project);
}));

router.patch('/:id', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), validate(updateProjectDetailsSchema), asyncHandler(async (req, res) => {
  const project = await projectService.updateProjectDetails(req.params.id, req.validated.body, req.user.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json(project);
}));

// Update project image
router.patch('/:id/image', authMiddleware, requireRoles('ADMIN_SUPER', 'ADMIN_COMPLIANCE'), asyncHandler(async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Image file is required' });
  }

  const imageUrl = `/uploads/${req.file.filename}`;
  const project = await projectService.updateProjectImage(req.params.id, imageUrl, req.user.id);
  
  if (!project) {
    return res.status(404).json({ error: 'Project not found' });
  }
  
  return res.json(project);
}));

// Archive/Delete project (soft delete - changes status to CLOSED)
router.delete('/:id', authMiddleware, requireRoles('ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const project = await projectService.archiveProject(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json({ message: 'Project archived successfully', project });
}));

module.exports = { projectRouter: router };
