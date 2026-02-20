# ENTITY RELATIONSHIP DIAGRAM (ERD) & DATABASE DESIGN
## SeedUp Platform - PostgreSQL Schema

**Version:** 1.0  
**Date:** February 13, 2026  
**Database:** PostgreSQL 12+  
**ORM:** Prisma Client v5.22+

---

## 1. ENTITY RELATIONSHIP DIAGRAM (TEXT REPRESENTATION)

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                          SEEDUP DATABASE SCHEMA v1.0                            │
└─────────────────────────────────────────────────────────────────────────────────┘

┌──────────────────┐              ┌─────────────────┐
│      User        │◄─────┐       │   UserRole      │
├──────────────────┤      │1......N├─────────────────┤
│ id (PK, UUID)    │      │       │ id (PK)         │
│ firstName        │      │       │ userId (FK)     │
│ lastName         │      │       │ role (ENUM)     │
│ email (UNIQUE)   │      │       └─────────────────┘
│ phone            │      │
│ passwordHash     │      │       ┌──────────────────┐
│ accountStatus    │      │──────◄│ KycProfile       │
│ createdAt        │      │1...1 ├──────────────────┤
│ updatedAt        │      │       │ id (PK)          │
└──────────────────┘      │       │ userId (FK)      │
        │                 │       │ status (ENUM)    │
        │ 1               │       │ validatedBy      │
        │                 │       │ validatedAt      │
        │                 │       │ rejectionReason  │
        └────────────┐    │       │ createdAt        │
                     │    │       │ updatedAt        │
                     │    └──────┤                   │
                     │           └──────────────────┘
                     │                    │
                  1  │                    │ 1
                     │                    │
        ┌────────────┴────────────┐      └──────────────┐
        │                         │                     │
        │                         │          ┌──────────────────┐
        │                         │         │ KycDocument      │
        │                         │         ├──────────────────┤
        │                         │         │ id (PK)          │
        │                         │         │ kycProfileId(FK) │
        │                         │         │ type (ENUM)      │
        │                         │         │ url              │
        │                         │         │ fileName         │
        │                         │         │ mimeType         │
        │                         │         │ size             │
        │                         │         │ uploadedBy       │
        │                         │         │ createdAt        │
        │                         │         └──────────────────┘
        │                         │
        │           1             │ 1            ┌───────────────────┐
        └───────────────┬─────────┴─────────────│    Wallet         │
                        │                       ├───────────────────┤
                        │                       │ id (PK)           │
                        │                       │ userId (FK)       │
                        │                       │ balance (DECIMAL) │
                        │                       │ pendingBalance    │
                        │                       │ currency          │
                        │                       │ isFrozen          │
                        │                       │ createdAt         │
                        │                       │ updatedAt         │
                        │                       └───────────────────┘
                        │                               │
                        │                            1  │
                        │                               │
        ┌───────────────┼───────────────────────────────┴────────┐
        │               │                                         │
        │               │              ┌──────────────────────────┴──────────┐
        │               │              │                                    │
        │               │         ┌────┴─────────────┐        ┌────────────┴───────┐
        │               │         │  Transaction     │        │  Subscription      │
        │               │         ├──────────────────┤        ├────────────────────┤
        │               │         │ id (PK)          │        │ id (PK)            │
        │               │         │ walletId (FK)    │        │ userId (FK)        │
        │               │         │ type (ENUM)      │        │ status (ENUM)      │
        │               │         │ amount (DECIMAL) │        │ stripeSubId        │
        │               │         │ status (ENUM)    │        │ startedAt          │
        │               │         │ reference        │        │ endedAt            │
        │               │         │ metadata         │        └────────────────────┘
        │               │         │ createdAt        │
        │               │         │ updatedAt        │
        │               │         └──────────────────┘
        │               │
        │               │
        │         ┌─────┴──────────────────────┐
        │         │                            │
        │    ┌────┴──────────────────┐    ┌───┴────────────────────┐
        │    │    Project            │    │   Investment           │
        │    ├───────────────────────┤    ├────────────────────────┤
        │    │ id (PK)               │    │ id (PK)                │
        │    │ title                 │    │ investorId (FK)        │
        │    │ description           │    │ projectId (FK)         │
        │    │ category              │    │ amount (DECIMAL)       │
        │    │ fundingTarget         │    │ expectedReturn         │
        │    │ minimumInvestment     │    │ status (ENUM)          │
        │    │ interestRate          │    │ paymentIntentId        │
        │    │ durationMonths        │    │ createdAt              │
        │    │ riskLevel             │    │ updatedAt              │
        │    │ porteurId (FK──┐      │    └──────┬─────────────────┘
        │    │ status (ENUM)  │      │           │
        │    │ startDate      │      │        1  │
        │    │ endDate        │      │           │
        │    │ amountCollected│      │      ┌────┴──────────────────┐
        │    │ createdAt      │      │      │ RepaymentSchedule    │
        │    │ updatedAt      │      │      ├──────────────────────┤
        │    └───┬────────────┘      │      │ id (PK)              │
        │        │                   │      │ investmentId (FK)    │
        │        │ 1                 │      │ dueDate              │
        │        │                   │      │ principalAmount      │
        │        │              ┌────┴──────│ interestAmount       │
        │        │              │           │ status (ENUM)        │
        │        │              │           │ paidAt               │
        │        │         ┌─────┴───┐      └──────────────────────┘
        │        │         │ Commission│
        │        │         ├───────────┤
        │        │         │ id (PK)   │
        │        │         │ projectId │
        │        │         │ rate      │
        │        │         │ type      │
        │        │         │ amount    │
        │        │         └───────────┘
        │        │
        │   ┌────┴──────────────────┐
        │   │ ProjectDocument       │
        │   ├───────────────────────┤
        │   │ id (PK)               │
        │   │ projectId (FK)        │
        │   │ type (ENUM)           │
        │   │ url                   │
        │   │ fileName              │
        │   │ mimeType              │
        │   │ size                  │
        │   │ uploadedBy            │
        │   │ createdAt             │
        │   └───────────────────────┘
        │
        └─────────────────────┬────────────────────┐
                              │                    │
                     ┌────────┴─────────┐   ┌──────┴──────────────┐
                     │ Notification     │   │ AdminActionLog      │
                     ├──────────────────┤   ├─────────────────────┤
                     │ id (PK)          │   │ id (PK)             │
                     │ userId (FK)      │   │ adminId (FK)        │
                     │ type (ENUM)      │   │ actionType (ENUM)   │
                     │ title            │   │ targetEntity        │
                     │ message          │   │ targetId            │
                     │ isRead           │   │ details (JSON)      │
                     │ createdAt        │   │ createdAt           │
                     └──────────────────┘   └─────────────────────┘
```

---

## 2. COMPLETE TABLE DEFINITIONS

### 2.1 User
```sql
CREATE TABLE "User" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "firstName" VARCHAR(255),
  "lastName" VARCHAR(255),
  email VARCHAR(255) NOT NULL UNIQUE,
  phone VARCHAR(20),
  "passwordHash" VARCHAR(255),
  "accountStatus" VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_user_email ON "User"(email);
CREATE INDEX idx_user_account_status ON "User"("accountStatus");
CREATE INDEX idx_user_created_at ON "User"("createdAt");
```

**Columns:**
- `id` (UUID, PK): Unique user identifier, generated by database
- `firstName` (VARCHAR): User's first name
- `lastName` (VARCHAR): User's last name
- `email` (VARCHAR, UNIQUE): Email address, must be unique
- `phone` (VARCHAR): Contact phone number
- `passwordHash` (VARCHAR): Hashed password (optional, Supabase handles auth)
- `accountStatus` (VARCHAR, ENUM): One of [ACTIVE, SUSPENDED]
- `createdAt` (TIMESTAMP): Account creation timestamp
- `updatedAt` (TIMESTAMP): Last update timestamp

**Constraints:**
- `UNIQUE(email)`: Prevents duplicate emails
- `NOT NULL` on email, accountStatus

---

### 2.2 UserRole
```sql
CREATE TABLE "UserRole" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  role VARCHAR(50) NOT NULL,
  FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE,
  UNIQUE("userId", role)
);

CREATE INDEX idx_user_role_user_id ON "UserRole"("userId");
CREATE INDEX idx_user_role_role ON "UserRole"(role);
```

**Columns:**
- `id` (UUID, PK): Role assignment ID
- `userId` (UUID, FK): Reference to User
- `role` (VARCHAR, ENUM): One of [ADMIN_SUPER, ADMIN_COMPLIANCE, ADMIN_FINANCIAL, PORTEUR, INVESTOR]

**Constraints:**
- `FOREIGN KEY(userId)` with `ON DELETE CASCADE`: Delete user = delete all roles
- `UNIQUE(userId, role)`: User can't have duplicate role

---

### 2.3 KycProfile
```sql
CREATE TABLE "KycProfile" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL UNIQUE,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  "validatedBy" UUID,
  "validatedAt" TIMESTAMP,
  "rejectionReason" TEXT,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE
);

CREATE INDEX idx_kyc_user_id ON "KycProfile"("userId");
CREATE INDEX idx_kyc_status ON "KycProfile"(status);
CREATE INDEX idx_kyc_created_at ON "KycProfile"("createdAt");
```

**Columns:**
- `id` (UUID, PK): KYC profile ID
- `userId` (UUID, FK, UNIQUE): One KYC per user
- `status` (VARCHAR, ENUM): One of [PENDING, APPROVED, REJECTED]
- `validatedBy` (UUID): Admin user who validated
- `validatedAt` (TIMESTAMP): When validation happened
- `rejectionReason` (TEXT): Reason if rejected
- `createdAt`, `updatedAt` (TIMESTAMP)

**Constraints:**
- `UNIQUE(userId)`: One KYC per user
- `FOREIGN KEY(userId)` with `ON DELETE CASCADE`

---

### 2.4 KycDocument
```sql
CREATE TABLE "KycDocument" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "kycProfileId" UUID NOT NULL,
  type VARCHAR(50) NOT NULL,
  url VARCHAR(1000) NOT NULL,
  "fileName" VARCHAR(255),
  "mimeType" VARCHAR(100),
  size INTEGER,
  "uploadedBy" UUID NOT NULL,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("kycProfileId") REFERENCES "KycProfile"(id) ON DELETE CASCADE,
  FOREIGN KEY ("uploadedBy") REFERENCES "User"(id)
);

CREATE INDEX idx_kyc_doc_kyc_profile_id ON "KycDocument"("kycProfileId");
CREATE INDEX idx_kyc_doc_type ON "KycDocument"(type);
```

**Columns:**
- `id` (UUID, PK): Document ID
- `kycProfileId` (UUID, FK): Parent KYC profile
- `type` (VARCHAR, ENUM): One of [IDENTITY, ADDRESS, SELFIE, OTHER]
- `url` (VARCHAR): Signed URL to Supabase Storage
- `fileName`, `mimeType`, `size`: File metadata
- `uploadedBy` (UUID, FK): User who uploaded
- `createdAt` (TIMESTAMP)

**Constraints:**
- `FOREIGN KEY(kycProfileId)` with `ON DELETE CASCADE`
- `FOREIGN KEY(uploadedBy)` with `ON DELETE SET NULL` (optional)

---

### 2.5 Project
```sql
CREATE TABLE "Project" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(500) NOT NULL,
  description TEXT NOT NULL,
  category VARCHAR(100),
  "fundingTarget" NUMERIC(14, 2) NOT NULL,
  "minimumInvestment" NUMERIC(14, 2) NOT NULL,
  "interestRate" NUMERIC(5, 2),
  "durationMonths" INTEGER,
  "riskLevel" VARCHAR(50),
  "porteurId" UUID NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'DRAFT',
  "startDate" TIMESTAMP,
  "endDate" TIMESTAMP,
  "amountCollected" NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("porteurId") REFERENCES "User"(id)
);

CREATE INDEX idx_project_porteur_id ON "Project"("porteurId");
CREATE INDEX idx_project_status ON "Project"(status);
CREATE INDEX idx_project_created_at ON "Project"("createdAt");
CREATE INDEX idx_project_status_created_at ON "Project"(status, "createdAt");
```

**Columns:**
- `id` (UUID, PK): Project ID
- `title`, `description`: Project info
- `category` (VARCHAR): e.g., "immobilier", "agriculture", "energie"
- `fundingTarget`, `minimumInvestment` (NUMERIC(14,2)): In TND (Decimal to handle cents)
- `interestRate` (NUMERIC(5,2)): Annual interest rate, e.g., 12.5%
- `durationMonths` (INTEGER): Project duration
- `riskLevel` (VARCHAR): Low, Medium, High
- `porteurId` (UUID, FK): Project owner
- `status` (VARCHAR, ENUM): [DRAFT, PENDING_APPROVAL, ACTIVE, FUNDED, CLOSED, DEFAULTED]
- `startDate`, `endDate`: Project timeline
- `amountCollected` (NUMERIC(14,2)): Running total of investments
- `createdAt`, `updatedAt` (TIMESTAMP)

**Constraints:**
- `NOT NULL` on title, description, fundingTarget, minimumInvestment, porteurId, status
- `FOREIGN KEY(porteurId)` with `ON DELETE CASCADE`

---

### 2.6 ProjectDocument
```sql
CREATE TABLE "ProjectDocument" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "projectId" UUID NOT NULL,
  type VARCHAR(50) NOT NULL,
  url VARCHAR(1000) NOT NULL,
  "fileName" VARCHAR(255),
  "mimeType" VARCHAR(100),
  size INTEGER,
  "uploadedBy" UUID NOT NULL,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("projectId") REFERENCES "Project"(id) ON DELETE CASCADE,
  FOREIGN KEY ("uploadedBy") REFERENCES "User"(id)
);

CREATE INDEX idx_project_doc_project_id ON "ProjectDocument"("projectId");
CREATE INDEX idx_project_doc_type ON "ProjectDocument"(type);
```

**Columns:** Similar to KycDocument but for projects
- `type` (VARCHAR, ENUM): [BUSINESS_PLAN, FINANCIALS, LICENSES, GUARANTEES, OTHER]

**Constraints:**
- `FOREIGN KEY(projectId)` with `ON DELETE CASCADE`

---

### 2.7 Wallet
```sql
CREATE TABLE "Wallet" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL UNIQUE,
  balance NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  "pendingBalance" NUMERIC(14, 2) NOT NULL DEFAULT 0.00,
  currency VARCHAR(10) NOT NULL DEFAULT 'TND',
  "isFrozen" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE
);

CREATE INDEX idx_wallet_user_id ON "Wallet"("userId");
CREATE INDEX idx_wallet_frozen ON "Wallet"("isFrozen");
```

**Columns:**
- `id` (UUID, PK): Wallet ID
- `userId` (UUID, FK, UNIQUE): One wallet per user
- `balance` (NUMERIC(14,2)): Available balance
- `pendingBalance` (NUMERIC(14,2)): Funds in escrow (waiting for threshold)
- `currency` (VARCHAR): "TND" (future: "EUR", "USD")
- `isFrozen` (BOOLEAN): Admin-controlled freeze
- `createdAt`, `updatedAt` (TIMESTAMP)

**Constraints:**
- `UNIQUE(userId)`: One wallet per user
- `NOT NULL` on balance, pendingBalance, currency, isFrozen
- `FOREIGN KEY(userId)` with `ON DELETE CASCADE`

---

### 2.8 Transaction
```sql
CREATE TABLE "Transaction" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "walletId" UUID NOT NULL,
  type VARCHAR(50) NOT NULL,
  amount NUMERIC(14, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  reference VARCHAR(500),
  metadata JSONB,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("walletId") REFERENCES "Wallet"(id)
);

CREATE INDEX idx_transaction_wallet_id ON "Transaction"("walletId");
CREATE INDEX idx_transaction_type ON "Transaction"(type);
CREATE INDEX idx_transaction_status ON "Transaction"(status);
CREATE INDEX idx_transaction_created_at ON "Transaction"("createdAt");
CREATE INDEX idx_transaction_wallet_created ON "Transaction"("walletId", "createdAt");
```

**Columns:**
- `id` (UUID, PK): Transaction ID
- `walletId` (UUID, FK): Parent wallet
- `type` (VARCHAR, ENUM): [DEPOSIT, WITHDRAWAL, INVESTMENT, REPAYMENT, COMMISSION, SUBSCRIPTION, REFUND]
- `amount` (NUMERIC(14,2)): Transaction amount
- `status` (VARCHAR, ENUM): [PENDING, SUCCESS, FAILED]
- `reference` (VARCHAR): Stripe intent ID, bank ref, etc.
- `metadata` (JSONB): Flexible data (projectId, investmentId, etc.)
- `createdAt`, `updatedAt` (TIMESTAMP)

**Constraints:**
- `NOT NULL` on walletId, type, amount, status
- `FOREIGN KEY(walletId)` with `ON DELETE CASCADE`

---

### 2.9 Investment
```sql
CREATE TABLE "Investment" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "investorId" UUID NOT NULL,
  "projectId" UUID NOT NULL,
  amount NUMERIC(14, 2) NOT NULL,
  "expectedReturn" NUMERIC(14, 2),
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  "paymentIntentId" VARCHAR(500) UNIQUE,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("investorId") REFERENCES "User"(id),
  FOREIGN KEY ("projectId") REFERENCES "Project"(id)
);

CREATE INDEX idx_investment_investor_id ON "Investment"("investorId");
CREATE INDEX idx_investment_project_id ON "Investment"("projectId");
CREATE INDEX idx_investment_status ON "Investment"(status);
CREATE INDEX idx_investment_created_at ON "Investment"("createdAt");
CREATE INDEX idx_investment_payment_intent_id ON "Investment"("paymentIntentId");
CREATE INDEX idx_investment_investor_project ON "Investment"("investorId", "projectId");
```

**Columns:**
- `id` (UUID, PK): Investment ID
- `investorId` (UUID, FK): Investor user
- `projectId` (UUID, FK): Project being funded
- `amount` (NUMERIC(14,2)): Investment amount
- `expectedReturn` (NUMERIC(14,2)): Calculated return amount
- `status` (VARCHAR, ENUM): [PENDING, ACTIVE, REPAID, LATE, DEFAULTED, CANCELLED]
- `paymentIntentId` (VARCHAR, UNIQUE): Stripe payment intent ID
- `createdAt`, `updatedAt` (TIMESTAMP)

**Constraints:**
- `NOT NULL` on investorId, projectId, amount, status
- `UNIQUE(paymentIntentId)`: One payment per investment
- `FOREIGN KEY(investorId)` and `FOREIGN KEY(projectId)` with `ON DELETE CASCADE`

---

### 2.10 RepaymentSchedule
```sql
CREATE TABLE "RepaymentSchedule" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "investmentId" UUID NOT NULL,
  "dueDate" TIMESTAMP NOT NULL,
  "principalAmount" NUMERIC(14, 2) NOT NULL,
  "interestAmount" NUMERIC(14, 2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'PENDING',
  "paidAt" TIMESTAMP,
  FOREIGN KEY ("investmentId") REFERENCES "Investment"(id) ON DELETE CASCADE
);

CREATE INDEX idx_repayment_investment_id ON "RepaymentSchedule"("investmentId");
CREATE INDEX idx_repayment_due_date ON "RepaymentSchedule"("dueDate");
CREATE INDEX idx_repayment_status ON "RepaymentSchedule"(status);
CREATE INDEX idx_repayment_investment_due ON "RepaymentSchedule"("investmentId", "dueDate");
```

**Columns:**
- `id` (UUID, PK): Schedule entry ID
- `investmentId` (UUID, FK): Parent investment
- `dueDate` (TIMESTAMP): When repayment is due
- `principalAmount`, `interestAmount` (NUMERIC(14,2)): Breakdown
- `status` (VARCHAR, ENUM): [PENDING, PAID, LATE]
- `paidAt` (TIMESTAMP): When payment received
- No createdAt (generated when project funded, immutable thereafter)

**Constraints:**
- `NOT NULL` on investmentId, dueDate, principalAmount, interestAmount, status
- `FOREIGN KEY(investmentId)` with `ON DELETE CASCADE`

---

### 2.11 Notification
```sql
CREATE TABLE "Notification" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  "isRead" BOOLEAN NOT NULL DEFAULT false,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE
);

CREATE INDEX idx_notification_user_id ON "Notification"("userId");
CREATE INDEX idx_notification_is_read ON "Notification"("isRead");
CREATE INDEX idx_notification_created_at ON "Notification"("createdAt");
CREATE INDEX idx_notification_user_read ON "Notification"("userId", "isRead", "createdAt");
```

**Columns:**
- `id` (UUID, PK): Notification ID
- `userId` (UUID, FK): Recipient user
- `type` (VARCHAR, ENUM): [IN_APP, EMAIL, PUSH]
- `title`, `message` (VARCHAR, TEXT): Notification content
- `isRead` (BOOLEAN): Read status
- `createdAt` (TIMESTAMP)

**Constraints:**
- `NOT NULL` on userId, type, title, message, isRead
- `FOREIGN KEY(userId)` with `ON DELETE CASCADE`

---

### 2.12 Commission
```sql
CREATE TABLE "Commission" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "projectId" UUID NOT NULL,
  "commissionRate" NUMERIC(5, 2) NOT NULL,
  type VARCHAR(50) NOT NULL,
  "commissionAmount" NUMERIC(14, 2) NOT NULL,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("projectId") REFERENCES "Project"(id) ON DELETE CASCADE
);

CREATE INDEX idx_commission_project_id ON "Commission"("projectId");
CREATE INDEX idx_commission_created_at ON "Commission"("createdAt");
```

**Columns:**
- `id` (UUID, PK): Commission record ID
- `projectId` (UUID, FK): Project
- `commissionRate` (NUMERIC(5,2)): Rate % (e.g., 5.00%)
- `type` (VARCHAR, ENUM): [COLLECTION, SUBSCRIPTION]
- `commissionAmount` (NUMERIC(14,2)): Calculated amount
- `createdAt` (TIMESTAMP)

**Constraints:**
- `NOT NULL` on projectId, commissionRate, type, commissionAmount
- `FOREIGN KEY(projectId)` with `ON DELETE CASCADE`

---

### 2.13 AdminActionLog
```sql
CREATE TABLE "AdminActionLog" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "adminId" UUID NOT NULL,
  "actionType" VARCHAR(50) NOT NULL,
  "targetEntity" VARCHAR(100) NOT NULL,
  "targetId" VARCHAR(500) NOT NULL,
  details JSONB,
  "createdAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY ("adminId") REFERENCES "User"(id)
);

CREATE INDEX idx_admin_action_admin_id ON "AdminActionLog"("adminId");
CREATE INDEX idx_admin_action_type ON "AdminActionLog"("actionType");
CREATE INDEX idx_admin_action_target ON "AdminActionLog"("targetEntity", "targetId");
CREATE INDEX idx_admin_action_created_at ON "AdminActionLog"("createdAt");
```

**Columns:**
- `id` (UUID, PK): Log entry ID
- `adminId` (UUID, FK): Admin user
- `actionType` (VARCHAR, ENUM): [KYC_APPROVE, KYC_REJECT, PROJECT_APPROVE, PROJECT_REJECT, DISBURSE_FUNDS, FREEZE_WALLET, UNFREEZE_WALLET, INVESTMENT_CONFIRM, OTHER]
- `targetEntity` (VARCHAR): Entity type ("User", "Project", "Investment", "Wallet")
- `targetId` (VARCHAR): Entity ID
- `details` (JSONB): Additional context (previous status, new status, reason)
- `createdAt` (TIMESTAMP)

**Constraints:**
- `NOT NULL` on adminId, actionType, targetEntity, targetId, createdAt
- `FOREIGN KEY(adminId)` with `ON DELETE SET NULL` (log unchanged even if admin deleted)
- **NO UPDATE/DELETE allowed** (append-only audit trail)

---

### 2.14 Subscription
```sql
CREATE TABLE "Subscription" (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'ACTIVE',
  "stripeSubscriptionId" VARCHAR(500),
  "startedAt" TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  "endedAt" TIMESTAMP,
  FOREIGN KEY ("userId") REFERENCES "User"(id) ON DELETE CASCADE
);

CREATE INDEX idx_subscription_user_id ON "Subscription"("userId");
CREATE INDEX idx_subscription_status ON "Subscription"(status);
```

**Columns:**
- `id` (UUID, PK): Subscription ID
- `userId` (UUID, FK): Subscriber
- `status` (VARCHAR, ENUM): [ACTIVE, CANCELLED, EXPIRED]
- `stripeSubscriptionId` (VARCHAR): Stripe subscription ID
- `startedAt`, `endedAt` (TIMESTAMP)

**Constraints:**
- `NOT NULL` on userId, status, startedAt
- `FOREIGN KEY(userId)` with `ON DELETE CASCADE`

---

## 3. INDEXES SUMMARY

### Primary Indexes (Performance Critical)
| Table | Columns | Type | Purpose |
|-------|---------|------|---------|
| User | email | UNIQUE | Fast login, no duplicates |
| User | accountStatus | Regular | Filter active/suspended users |
| UserRole | (userId, role) | UNIQUE | Prevent duplicate roles, FK join |
| KycProfile | userId | UNIQUE | One KYC per user |
| KycProfile | status | Regular | List pending KYCs |
| Project | porteurId | Regular | Porteur's projects |
| Project | status | Regular | Filter by lifecycle |
| Project | (status, createdAt) | Composite | List active projects, sorted |
| Wallet | userId | UNIQUE | One wallet per user |
| Transaction | walletId | Regular | Wallet transaction history |
| Transaction | (walletId, createdAt) | Composite | Paginated history |
| Investment | investorId | Regular | Investor's investments |
| Investment | projectId | Regular | Project's investors |
| Investment | (investorId, projectId) | Composite | Investor limits check |
| Investment | paymentIntentId | UNIQUE | Payment confirmation |
| RepaymentSchedule | (investmentId, dueDate) | Composite | Late payment detection |
| Notification | (userId, isRead, createdAt) | Composite | User's unread notifications |
| AdminActionLog | createdAt | Regular | Audit trail ordering |

---

## 4. CONSTRAINTS & BUSINESS RULES

### 4.1 Not-Null Constraints
- **User:** email, accountStatus
- **Project:** title, description, fundingTarget, minimumInvestment, porteurId, status
- **Investment:** investorId, projectId, amount, status
- **Wallet:** balance, pendingBalance, currency, isFrozen
- **Transaction:** walletId, type, amount, status

### 4.2 Unique Constraints
- **User.email:** No duplicate emails
- **KycProfile.userId:** One KYC per user
- **UserRole.(userId, role):** User can't have same role twice
- **Wallet.userId:** One wallet per user
- **Investment.paymentIntentId:** Each Stripe intent maps to one investment

### 4.3 Foreign Key Constraints
All with `ON DELETE CASCADE` (except AdminActionLog, which sets to NULL):
- **UserRole.userId** → User.id
- **KycProfile.userId** → User.id
- **KycDocument.kycProfileId** → KycProfile.id
- **ProjectDocument.projectId** → Project.id
- **Investment.investorId** → User.id
- **Investment.projectId** → Project.id
- **RepaymentSchedule.investmentId** → Investment.id
- **Wallet.userId** → User.id
- **Transaction.walletId** → Wallet.id
- **Notification.userId** → User.id
- **Commission.projectId** → Project.id
- **Subscription.userId** → User.id

### 4.4 Domain Constraints (Application Level)
- **Investment amount** ≥ Project.minimumInvestment
- **Investor sum per project** ≤ 10,000 TND
- **Project total funding** ≤ 2,000,000 TND
- **Project.status transitions:** DRAFT → PENDING_APPROVAL → ACTIVE → (FUNDED|CLOSED|DEFAULTED)
- **Investment.status transitions:** PENDING → ACTIVE → (REPAID|LATE|DEFAULTED); PENDING → CANCELLED
- **KYC mandatory** before investment (application check)
- **Wallet.balance** ≥ 0 (always)
- **RepaymentSchedule status = LATE** if today > dueDate (batch job)

---

## 5. DATA TYPES SUMMARY

| Type | Usage | PostgreSQL Type | Example |
|------|-------|-----------------|---------|
| **UUID** | Primary/Foreign keys | UUID | `550e8400-e29b-41d4-a716-446655440000` |
| **VARCHAR(N)** | Text fields (email, name, titles) | VARCHAR | `"Ahmed Ben Salem"` |
| **TEXT** | Long text (descriptions, reasons) | TEXT | Project description (unlimited) |
| **NUMERIC(14,2)** | Money (balance, amount, interest) | NUMERIC | `1000.50` (TND with cents) |
| **NUMERIC(5,2)** | Percentages (interest rate, commission) | NUMERIC | `12.50` (12.5%) |
| **INTEGER** | Whole numbers (duration months, document size) | INTEGER | `12`, `2048000` |
| **BOOLEAN** | Flags (isFrozen, isRead) | BOOLEAN | `true`, `false` |
| **TIMESTAMP** | Dates/times (createdAt, paidAt) | TIMESTAMP | `2026-02-13 10:30:45.123+00:00` |
| **JSONB** | Semi-structured (metadata, details) | JSONB | `{"projectId":"...", "reason":"..."}`|
| **VARCHAR(50)** | ENUM-like (status, roles) | VARCHAR | `'ACTIVE'`, `'PENDING'` |

---

## 6. MIGRATION STRATEGY

### 6.1 Initial Deployment (Current)

#### Phase 1: Database Creation
```bash
# 1. Connect to PostgreSQL (already done)
psql -U seedup -d seedupdb

# 2. Create enums (explicit, not Prisma-generated)
CREATE TYPE "Role" AS ENUM (
  'ADMIN_SUPER', 'ADMIN_COMPLIANCE', 'ADMIN_FINANCIAL', 'PORTEUR', 'INVESTOR'
);

CREATE TYPE "AccountStatus" AS ENUM ('ACTIVE', 'SUSPENDED');
CREATE TYPE "KYCStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');
CREATE TYPE "ProjectStatus" AS ENUM (
  'DRAFT', 'PENDING_APPROVAL', 'ACTIVE', 'FUNDED', 'CLOSED', 'DEFAULTED'
);
CREATE TYPE "InvestmentStatus" AS ENUM (
  'PENDING', 'ACTIVE', 'REPAID', 'LATE', 'DEFAULTED', 'CANCELLED'
);
CREATE TYPE "TransactionType" AS ENUM (
  'DEPOSIT', 'WITHDRAWAL', 'INVESTMENT', 'REPAYMENT', 'COMMISSION', 'SUBSCRIPTION', 'REFUND'
);
CREATE TYPE "TransactionStatus" AS ENUM ('PENDING', 'SUCCESS', 'FAILED');
CREATE TYPE "RepaymentStatus" AS ENUM ('PENDING', 'PAID', 'LATE');
CREATE TYPE "NotificationType" AS ENUM ('IN_APP', 'EMAIL', 'PUSH');
CREATE TYPE "CommissionType" AS ENUM ('COLLECTION', 'SUBSCRIPTION');
CREATE TYPE "AdminActionType" AS ENUM (
  'KYC_APPROVE', 'KYC_REJECT', 'PROJECT_APPROVE', 'PROJECT_REJECT',
  'DISBURSE_FUNDS', 'FREEZE_WALLET', 'UNFREEZE_WALLET',
  'INVESTMENT_CONFIRM', 'OTHER'
);
CREATE TYPE "KycDocumentType" AS ENUM ('IDENTITY', 'ADDRESS', 'SELFIE', 'OTHER');
CREATE TYPE "ProjectDocumentType" AS ENUM (
  'BUSINESS_PLAN', 'FINANCIALS', 'LICENSES', 'GUARANTEES', 'OTHER'
);
CREATE TYPE "SubscriptionStatus" AS ENUM ('ACTIVE', 'CANCELLED', 'EXPIRED');
```

#### Phase 2: Prisma Migration
```bash
cd backend
npm run prisma:migrate -- --name initial_schema
```

This creates `/backend/prisma/migrations/[timestamp]_initial_schema/migration.sql` with all table definitions.

#### Phase 3: Seed Database (Optional, for testing)
```bash
npm run prisma:seed
```

Create [backend/prisma/seed.js](backend/prisma/seed.js):
```javascript
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Create test users
  const admin = await prisma.user.create({
    data: {
      id: 'admin-001',
      email: 'admin@seedup.tn',
      firstName: 'Admin',
      lastName: 'User',
      accountStatus: 'ACTIVE',
      roles: {
        create: { role: 'ADMIN_SUPER' }
      },
      wallet: {
        create: { balance: 0, pendingBalance: 0, currency: 'TND' }
      },
      kycProfile: {
        create: { status: 'APPROVED' }
      }
    }
  });
  console.log('Created admin:', admin);
}

main()
  .catch(e => { throw e; })
  .finally(() => prisma.$disconnect());
```

---

### 6.2 Ongoing Migrations (Updates)

#### Adding a New Column
```bash
cd backend

# 1. Update schema.prisma (add field to model)
# Example: Add `metadata` field to Project
model Project {
  ...
  metadata JSONB?  @default("{}")
  ...
}

# 2. Create migration
npm run prisma:migrate -- --name add_metadata_to_project

# 3. Review generated SQL in /prisma/migrations/[timestamp]_add_metadata_to_project/migration.sql

# 4. Apply in dev
prisma:migrate (interactive, auto-applies)

# 5. For production: test in staging first, then apply with:
npm run prisma:migrate -- deploy
```

#### Enum Changes
```bash
# Add new enum value to existing type
# 1. Update Prisma schema (add to enum)
enum ProjectStatus {
  DRAFT
  PENDING_APPROVAL
  ACTIVE
  FUNDED
  CLOSED
  DEFAULTED
  ON_HOLD  // NEW
}

# 2. Create migration
npm run prisma:migrate -- --name add_on_hold_to_project_status

# 3. Prisma generates ALTER TYPE statement
# Note: Can't remove enum values (breaking change)
```

#### Dropping a Column (Rare)
```bash
# 1. Remove field from schema.prisma
# 2. Create migration
npm run prisma:migrate -- --name remove_unused_field

# 3. Review SQL (should be DROP COLUMN)
# 4. Deploy after backup
```

---

### 6.3 Backup & Restore Strategy

#### Automated Daily Backups
```bash
# In cron job (3 AM daily)
pg_dump -U seedup -d seedupdb -Fc > /backups/seedupdb_$(date +%Y%m%d).dump

# Compress & upload to S3
gzip /backups/seedupdb_$(date +%Y%m%d).dump
aws s3 cp /backups/seedupdb_$(date +%Y%m%d).dump.gz s3://seedup-backups/
```

#### Restore from Backup
```bash
# Download from S3
aws s3 cp s3://seedup-backups/seedupdb_20260213.dump.gz /tmp/

# Decompress
gunzip /tmp/seedupdb_20260213.dump.gz

# Restore to new database
pg_restore -U seedup -d seedupdb_restored /tmp/seedupdb_20260213.dump

# Verify & swap
# (Test queries, then swap if OK)
```

#### Point-in-Time Recovery (PITR)
- PostgreSQL WAL (Write-Ahead Log) enabled
- Retention: 7 days
- Can restore to any moment within 7 days
- Requires separate WAL archive (S3 or EBS snapshot)

---

### 6.4 Data Validation During Migrations

#### Pre-Migration Checks
```bash
# 1. Validate data integrity
SELECT COUNT(*) FROM "Investment" 
WHERE amount <= 0;  -- Should be 0

SELECT COUNT(*) FROM "Wallet" 
WHERE balance < 0;  -- Should be 0

# 2. Check orphaned FKs
SELECT i.id FROM "Investment" i
LEFT JOIN "Project" p ON i."projectId" = p.id
WHERE p.id IS NULL;  -- Should return 0 rows
```

#### Post-Migration Validation
```bash
# 1. Verify schema
\d "Project"  -- List columns

# 2. Check indexes created
SELECT indexname FROM pg_indexes WHERE tablename = 'Investment';

# 3. Count rows preserved
SELECT COUNT(*) FROM "Investment";  -- Should match pre-migration
```

---

### 6.5 Performance Considerations During Migration

#### Large Table Operations (> 1M rows)
- Use `CONCURRENTLY` for index creation (non-blocking)
- Use `NOT VALID` constraint (validate later)
- Schedule during low-traffic window (2 AM UTC)
- Monitor disk space (migration needs 2x table size)

```sql
-- Non-blocking index creation
CREATE INDEX CONCURRENTLY idx_new_col ON "LargeTable"(new_col);

-- Validate constraint later
ALTER TABLE "LargeTable" VALIDATE CONSTRAINT new_constraint;
```

---

### 6.6 Rollback Strategy

#### Automated Rollback
```bash
# Prisma tracks migrations
npm run prisma:migrate resolve --rolled-back [migration-name]
# (Rare, use only if migration failed)

# Manual rollback (safest)
# 1. Restore from backup (PITR or dump)
# 2. Revert schema.prisma changes
# 3. Document incident
```

#### Prevention
- Always test migrations on staging database first
- Use separate dev/staging/prod environments
- Keep backup before major changes
- Monitor disk space and query performance during migration

---

## 7. SCHEMA SUMMARY STATISTICS

| Metric | Value |
|--------|-------|
| **Total Tables** | 14 |
| **Total Columns** | 121 |
| **Primary Keys** | 14 (all UUID) |
| **Foreign Keys** | 23 |
| **Unique Constraints** | 7 |
| **Indexes** | 45+ (including composites) |
| **Enums** | 12 |
| **JSONB Fields** | 2 (metadata, details) |
| **Decimal Fields** | 14 (monetary amounts) |
| **Timestamp Fields** | 28 |

---

## 8. SCALABILITY ROADMAP

### Phase 1 (Current - 100K users)
- Single PostgreSQL instance
- Daily backups to S3
- Redis cache for frequently accessed data (project list, user roles)

### Phase 2 (1M users)
- Read replicas for reporting queries
- Partition Transaction table by createdAt (monthly)
- Separate analytics database (data warehouse)

### Phase 3 (10M+ users)
- Sharding by investorId (distribute investments across databases)
- Separate KYC/Compliance database (encrypted, isolated)
- Time-series database for transaction analytics

---

**End of ERD & Database Design Document**
