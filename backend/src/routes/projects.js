const express = require('express');
const { z } = require('zod');
const { authMiddleware, optionalAuthMiddleware } = require('../middleware/auth');
const { requireRoles } = require('../middleware/roles');
const { requireKycApproved } = require('../middleware/kyc');
const { validate } = require('../middleware/validate');
const { asyncHandler } = require('../utils/asyncHandler');
const projectService = require('../services/projectService');

const router = express.Router();

const createProjectSchema = z.object({
  body: z.object({
    title: z.string().min(2),
    description: z.string().min(3),
    category: z.string().optional(),
    location: z.string().optional(),
    fundingTarget: z.number().positive(),
    minimumInvestment: z.number().positive(),
    interestRate: z.number().positive().max(999.99).optional(),
    durationMonths: z.number().int().positive().optional(),
    riskLevel: z.enum(['VERY_LOW', 'LOW', 'MODERATE', 'HIGH', 'VERY_HIGH']).default('MODERATE'),
  }),
});

const updateStatusSchema = z.object({
  body: z.object({
    status: z.enum(['DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'FUNDED', 'CLOSED', 'REJECTED']),
    force: z.boolean().optional(),
  }),
});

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
  })));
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

router.post('/', authMiddleware, requireRoles('PORTEUR', 'ADMIN_SUPER'), requireKycApproved, validate(createProjectSchema), asyncHandler(async (req, res) => {
  const project = await projectService.createProject(req.validated.body, req.user.id);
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

router.post('/:id/submit', authMiddleware, requireRoles('PORTEUR', 'ADMIN_SUPER'), requireKycApproved, asyncHandler(async (req, res) => {
  const project = await projectService.submitProject(req.params.id, req.user.id);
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
  const project = await projectService.updateProjectStatus(req.params.id, req.validated.body.status, req.user.id, req.validated.body.force);
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json(project);
}));

// Archive/Delete project (soft delete - changes status to CLOSED)
router.delete('/:id', authMiddleware, requireRoles('ADMIN_SUPER'), asyncHandler(async (req, res) => {
  const project = await projectService.archiveProject(req.params.id, req.user.id);
  if (!project) return res.status(404).json({ error: 'Not found' });
  return res.json({ message: 'Project archived successfully', project });
}));

module.exports = { projectRouter: router };
