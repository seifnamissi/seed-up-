Seedup backend (Express + Prisma)

This backend uses Express, Prisma (PostgreSQL), Supabase Auth (JWT verification), and Stripe for payment intents + webhooks. It provides KYC, projects, investments, wallets, notifications, admin actions, and reports.

Quick start

1) Configure environment variables in .env (see .env.example).

2) Install dependencies and run migrations:

```powershell
Set-Location -Path "C:\Users\namis\Desktop\seedup\backend"
npm install
npm run prisma:migrate
```

3) Start the API:

```powershell
npm run dev
```

Key endpoints (non-exhaustive)

- GET /health
- GET /projects
- GET /projects/:id
- POST /projects (porteurs, KYC required)
- POST /projects/:id/submit
- POST /projects/:id/approve (admin)
- POST /projects/:id/authorize-disburse (admin)

- POST /create-payment-intent (investor, KYC required)
- POST /webhooks/stripe (Stripe webhook)

- GET /investments (admin or investor)
- POST /investments/:id/confirm (admin)

- GET /kyc/me
- POST /kyc
- POST /kyc/:userId/approve (admin)
- POST /kyc/:userId/reject (admin)

- GET /wallets/me
- POST /wallets/:id/freeze (admin)
- POST /wallets/:id/unfreeze (admin)

- GET /notifications
- POST /notifications/:id/read

- GET /admin/reports/summary (admin)
- GET /admin/actions (admin)

Notes

- Upload KYC and project documents to Supabase Storage (private buckets) and store file metadata via /kyc and project document endpoints.
- Stripe webhook must receive raw body and validate signature (already configured).
- Rate limiting defaults to 100 requests/min per user or IP.
