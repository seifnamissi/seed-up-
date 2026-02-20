require('dotenv').config();
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const DATA_FILE = path.join(__dirname, 'data.json');

function readData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch (err) {
    return { users: [], projects: [], investments: [] };
  }
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Auth middleware: if SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set,
// validate incoming Bearer JWT with Supabase. Otherwise fall back to the
// simple header-based shim used in the prototype.
const { createClient } = require('@supabase/supabase-js');
let supabase = null;
if (process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
  supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false }
  });
}

async function authMiddleware(req, res, next) {
  // If Supabase configured, expect Authorization: Bearer <token>
  if (supabase) {
    const authHeader = req.header('authorization') || req.header('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing Bearer token' });
    }
    const token = authHeader.split(' ')[1];
    try {
      const { data, error } = await supabase.auth.getUser(token);
      if (error || !data?.user) return res.status(401).json({ error: 'Invalid token' });
      const user = data.user;
      // Attach minimal user info. Optionally use user.app_metadata to store role.
      req.user = {
        id: user.id,
        email: user.email,
        // try to read role from user metadata (app_metadata or user_metadata)
        role: (user.user_metadata && user.user_metadata.role) || (user.app_metadata && user.app_metadata.role) || 'investor'
      };
      return next();
    } catch (err) {
      console.error('Supabase auth error', err);
      return res.status(401).json({ error: 'Auth error' });
    }
  }

  // Fallback shim (prototype): headers x-user-id and x-user-role
  const userId = req.header('x-user-id');
  const role = req.header('x-user-role');
  if (!userId || !role) {
    return res.status(401).json({ error: 'Missing auth headers (x-user-id, x-user-role). For prototype only.' });
  }
  req.user = { id: userId, role };
  next();
}

function adminOnly(req, res, next) {
  if (req.user && req.user.role === 'admin') return next();
  return res.status(403).json({ error: 'Admin only' });
}

app.get('/health', (req, res) => res.json({ ok: true }));

// Get all projects (public)
app.get('/projects', (req, res) => {
  const data = readData();
  res.json(data.projects);
});

// Get single project
app.get('/projects/:id', (req, res) => {
  const data = readData();
  const p = data.projects.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  res.json(p);
});

// Create project (role: porteur)
app.post('/projects', authMiddleware, (req, res) => {
  if (req.user.role !== 'porteur') return res.status(403).json({ error: 'Only porteurs can create projects' });
  const data = readData();
  const { title, shortDescription, fullDescription, amountRequested, durationMonths } = req.body;
  if (!title || !shortDescription || !amountRequested) return res.status(400).json({ error: 'Missing fields' });
  const project = {
    id: Date.now().toString(),
    title,
    shortDescription,
    fullDescription: fullDescription || '',
    ownerId: req.user.id,
    category: req.body.category || null,
    amountRequested: Number(amountRequested),
    amountRaised: 0,
    interestRate: req.body.interestRate || null,
    durationMonths: durationMonths || null,
    status: 'draft',
    milestones: [],
    images: req.body.images || [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  data.projects.push(project);
  writeData(data);
  res.status(201).json(project);
});

// Submit project for admin validation (owner only)
app.post('/projects/:id/submit', authMiddleware, (req, res) => {
  const data = readData();
  const p = data.projects.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (p.ownerId !== req.user.id) return res.status(403).json({ error: 'Only owner can submit' });
  p.status = 'submitted';
  p.updatedAt = new Date().toISOString();
  writeData(data);
  res.json(p);
});

// Admin approves project
app.post('/projects/:id/approve', authMiddleware, adminOnly, (req, res) => {
  const data = readData();
  const p = data.projects.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  p.status = 'approved';
  p.updatedAt = new Date().toISOString();
  writeData(data);
  res.json(p);
});

// Investor funds a project (prototype: records an investment). In production this should be triggered after successful Stripe payment/webhook.
app.post('/projects/:id/invest', authMiddleware, (req, res) => {
  if (req.user.role !== 'investor') return res.status(403).json({ error: 'Only investors can fund' });
  const data = readData();
  const p = data.projects.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  const { amount } = req.body;
  if (!amount || Number(amount) <= 0) return res.status(400).json({ error: 'Invalid amount' });
  const inv = {
    id: Date.now().toString(),
    projectId: p.id,
    investorId: req.user.id,
    amount: Number(amount),
    date: new Date().toISOString(),
    status: 'pending' // should be 'confirmed' after payment/webhook
  };
  data.investments.push(inv);
  // accumulate amountRaised only when admin confirms or after payment webhook in production
  writeData(data);
  res.status(201).json(inv);
});

// Admin confirms an investment (marks confirmed and adds to project.amountRaised)
app.post('/investments/:id/confirm', authMiddleware, adminOnly, (req, res) => {
  const data = readData();
  const inv = data.investments.find((x) => x.id === req.params.id);
  if (!inv) return res.status(404).json({ error: 'Not found' });
  if (inv.status === 'confirmed') return res.status(400).json({ error: 'Already confirmed' });
  inv.status = 'confirmed';
  const p = data.projects.find((x) => x.id === inv.projectId);
  if (p) p.amountRaised = (Number(p.amountRaised) || 0) + Number(inv.amount);
  writeData(data);
  res.json(inv);
});

// Admin authorizes disbursement when amountReached
app.post('/projects/:id/authorize-disburse', authMiddleware, adminOnly, (req, res) => {
  const data = readData();
  const p = data.projects.find((x) => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'Not found' });
  if (Number(p.amountRaised) < Number(p.amountRequested)) return res.status(400).json({ error: 'Funding goal not reached' });
  p.status = 'in_progress';
  p.disbursedAt = new Date().toISOString();
  writeData(data);
  res.json(p);
});

// Simple route to list investments
app.get('/investments', (req, res) => {
  const data = readData();
  res.json(data.investments);
});

app.listen(PORT, () => console.log(`Prototype backend listening on ${PORT}`));
