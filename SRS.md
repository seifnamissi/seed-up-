# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## SeedUp - Crowdfunding & Investment Platform

**Version:** 1.0  
**Date:** February 13, 2026  
**Project:** SeedUp Crowdfunding Platform  
**Organization:** SeedUp  
**Status:** Active Development

---

## 1. EXECUTIVE SUMMARY

SeedUp is a Tunisian crowdfunding and peer-to-peer investment platform enabling entrepreneurs (porteurs de projets) to raise capital from a community of retail investors. The platform facilitates project posting, investor funding, wallet management, KYC/AML compliance, repayment tracking, and comprehensive admin oversight for regulatory compliance.

---

## 2. FUNCTIONAL REQUIREMENTS

### 2.1 Authentication & User Management

#### FR1.1: User Registration
- **Description:** Users can register as investors or project owners (porteurs)
- **Actors:** Anonymous user, Supabase Auth service
- **Preconditions:** User has valid email
- **Steps:**
  1. User enters email, password, first/last name, phone
  2. System validates email format and uniqueness
  3. Supabase Auth creates account with JWT token
  4. Backend creates User record with INVESTOR role by default
  5. Wallet and KYC profile auto-created (balance = 0, KYC status = PENDING)
- **Postconditions:** User account created, ready for KYC verification

#### FR1.2: User Login
- **Description:** User authenticates and receives JWT token
- **Actors:** User, Supabase Auth
- **Preconditions:** User has registered account
- **Steps:**
  1. User submits email + password
  2. Supabase Auth validates credentials
  3. JWT token returned to client
  4. Backend verifies token on each API request
  5. User metadata (roles) loaded from user_metadata or app_metadata
- **Postconditions:** Authenticated session established

#### FR1.3: Role Assignment
- **Description:** Admin assigns roles to users (INVESTOR, PORTEUR, ADMIN_SUPER, ADMIN_COMPLIANCE, ADMIN_FINANCIAL)
- **Actors:** Admin, User
- **Preconditions:** User exists; admin has permission
- **Steps:**
  1. Admin selects user and assigns role(s)
  2. Role inserted into UserRole table (many-to-many)
  3. User can hold multiple roles (e.g., INVESTOR + PORTEUR)
- **Postconditions:** Role persisted; user gains role-based permissions

#### FR1.4: Guest Login (Optional)
- **Description:** User can browse projects without authentication
- **Actors:** Anonymous user
- **Preconditions:** None
- **Steps:**
  1. User taps "Entrer en tant que visiteur"
  2. System creates mock guest session
  3. User can view projects, but investing blocked
- **Postconditions:** Limited guest access granted

---

### 2.2 Know-Your-Customer (KYC) & Compliance

#### FR2.1: KYC Document Upload
- **Description:** Users submit identity, address, and selfie for verification
- **Actors:** User, Supabase Storage
- **Preconditions:** User authenticated and has wallet
- **Steps:**
  1. User navigates to KYC section
  2. Uploads identity document (ID/passport, PDF/image)
  3. Uploads proof of address (utility bill, rental contract, PDF/image)
  4. Uploads selfie (image)
  5. Files uploaded to Supabase Storage (private bucket)
  6. File URLs stored in KycDocument table
  7. KYC status set to PENDING
- **Postconditions:** KYC documents stored, pending admin review

#### FR2.2: KYC Admin Review & Approval
- **Description:** Compliance admin reviews KYC and approves or rejects
- **Actors:** ADMIN_COMPLIANCE
- **Preconditions:** User submitted KYC; admin has permission
- **Steps:**
  1. Admin views KYC documents via signed URLs
  2. Admin validates identity, address, and selfie match
  3. Admin approves (KYC status = APPROVED) or rejects (status = REJECTED, add rejection reason)
  4. System logs admin action in AdminActionLog
  5. User receives notification
- **Postconditions:** KYC status updated; user can invest if approved

#### FR2.3: KYC-Gated Investment
- **Description:** Investors cannot invest without KYC approval
- **Actors:** Investor
- **Preconditions:** Investment attempted; KYC not approved
- **Steps:**
  1. Investor tries to invest in project
  2. Backend checks KYC status
  3. If status ≠ APPROVED, return 403 with message "KYC approval required"
  4. If approved, proceed to payment
- **Postconditions:** Non-KYC users blocked from investing

---

### 2.3 Project Management

#### FR3.1: Create Project (Draft)
- **Description:** Porteur creates new project in draft status
- **Actors:** PORTEUR (role-gated)
- **Preconditions:** User has PORTEUR role; KYC approved; authenticated
- **Steps:**
  1. Porteur fills form: title, description, category, fundingTarget, minimumInvestment, interestRate, durationMonths, riskLevel
  2. Validation: title ≥ 2 chars, description ≥ 10 chars, amounts > 0
  3. Create Project with status = DRAFT, porteurId = userId
  4. Auto-create empty ProjectDocument list
- **Postconditions:** Project created in DRAFT status

#### FR3.2: Submit Project for Approval
- **Description:** Porteur submits draft project for admin review
- **Actors:** PORTEUR
- **Preconditions:** Project status = DRAFT; user is owner
- **Steps:**
  1. Porteur clicks "Submit for approval"
  2. Porteur must upload project documents (business plan, financials, licenses, guarantees)
  3. Status changed to PENDING_APPROVAL
  4. Admin receives notification
- **Postconditions:** Project in PENDING_APPROVAL; awaiting admin decision

#### FR3.3: Admin Approve/Reject Project
- **Description:** Admin reviews project docs and approves/rejects
- **Actors:** ADMIN_SUPER, ADMIN_COMPLIANCE
- **Preconditions:** Project status = PENDING_APPROVAL
- **Steps:**
  1. Admin views project details and documents
  2. Admin checks business viability, risk level, compliance
  3. Admin approves (status = ACTIVE, startDate = now) or rejects (status = REJECTED)
  4. Log action in AdminActionLog
  5. Porteur receives notification
- **Postconditions:** Project active (investors can invest) or rejected (porteur notified)

#### FR3.4: List Projects
- **Description:** Users view all active projects (or all if admin)
- **Actors:** Any user
- **Preconditions:** Authenticated or guest
- **Steps:**
  1. User/guest requests /projects
  2. If admin: return all projects (all statuses)
  3. If non-admin: return projects with status = ACTIVE only
  4. Sort by createdAt descending
- **Postconditions:** Project list returned

#### FR3.5: View Project Details
- **Description:** User views detailed project information
- **Actors:** Any user
- **Preconditions:** Project exists
- **Steps:**
  1. User clicks on project card → navigates to /project/:id
  2. Fetch project from backend
  3. Display: title, description, owner info, funding progress, investor count, risks, minimum investment, repayment terms
  4. Show "Invest" button if user is authenticated investor
- **Postconditions:** Project detail page rendered

#### FR3.6: Project Status Lifecycle
- **Description:** Projects progress through defined statuses
- **Statuses:**
  - **DRAFT:** Porteur creating/editing
  - **PENDING_APPROVAL:** Awaiting admin review
  - **ACTIVE:** Admin approved, investors can invest
  - **FUNDED:** Minimum 70% funding reached, disbursement authorized by admin
  - **CLOSED:** Project ended (repayments complete or deadline passed)
  - **DEFAULTED:** Borrower defaulted on repayments
- **Transitions:** Porteur controls DRAFT→PENDING_APPROVAL; Admin controls PENDING_APPROVAL→ACTIVE; Admin/system controls ACTIVE→FUNDED/DEFAULTED/CLOSED

---

### 2.4 Investment & Payment Processing

#### FR4.1: Create Payment Intent (Stripe)
- **Description:** Investor initiates investment payment
- **Actors:** Investor, Stripe, Backend
- **Preconditions:** User authenticated; KYC approved; project active; amount ≥ minimumInvestment
- **Steps:**
  1. Investor clicks "Invest" on project, enters amount
  2. Frontend calls POST /create-payment-intent with { amount, projectId }
  3. Backend validates:
     - Project status = ACTIVE
     - Amount ≥ minimumInvestment
     - Investor not exceeding limits (max 10,000 TND per project, max 2,000,000 per project)
  4. Create Stripe PaymentIntent with amount (in cents), currency, metadata {projectId, investorId}
  5. Return clientSecret to frontend
- **Postconditions:** PaymentIntent created; frontend can present payment sheet

#### FR4.2: Confirm Investment After Payment Success
- **Description:** After successful Stripe payment, investment confirmed and wallet updated
- **Actors:** Stripe webhook, Backend
- **Preconditions:** PaymentIntent succeeded
- **Steps:**
  1. Stripe sends POST /webhooks/stripe with event type payment_intent.succeeded
  2. Backend verifies webhook signature
  3. Extract paymentIntentId from event
  4. Call confirmInvestmentByPaymentIntent(paymentIntentId)
  5. Find Investment with status = PENDING, paymentIntentId = intent
  6. Update Investment status = ACTIVE
  7. Increment Project.amountCollected += investment.amount
  8. Create Transaction record (type = INVESTMENT, amount, status = SUCCESS)
  9. Send notification to investor ("Investment confirmed")
- **Postconditions:** Investment active; project balance updated; investor notified

#### FR4.3: Investment Limits
- **Description:** System enforces investment caps
- **Limits:**
  - Max per investor per project: 10,000 TND
  - Max per project total: 2,000,000 TND
- **Implementation:**
  - Check in createInvestment() before inserting
  - Use aggregate queries on Investment table
  - Return 400 if limits exceeded
- **Postconditions:** Over-limit investments rejected

#### FR4.4: Investment Status Tracking
- **Description:** Investment lifecycle tracked
- **Statuses:**
  - **PENDING:** Payment initiated, not yet confirmed
  - **ACTIVE:** Payment confirmed, investor earning interest
  - **REPAID:** All principal + interest received
  - **LATE:** Repayment overdue
  - **DEFAULTED:** Borrower unable to repay
  - **CANCELLED:** Payment failed or investor withdrew
- **Transitions:** PENDING→ACTIVE (payment confirmed); ACTIVE→REPAID/LATE/DEFAULTED (repayment events); PENDING→CANCELLED (payment failed)

---

### 2.5 Wallet & Balance Management

#### FR5.1: Wallet Creation
- **Description:** Auto-create wallet for each user
- **Actors:** System, Backend
- **Preconditions:** User created
- **Steps:**
  1. User registered via FR1.1
  2. Backend auto-creates Wallet with:
     - userId = user.id
     - balance = 0
     - pendingBalance = 0 (funds awaiting project funding threshold)
     - currency = TND
     - isFrozen = false
- **Postconditions:** Wallet exists

#### FR5.2: View Wallet Balance
- **Description:** User views current balance and pending balance
- **Actors:** User
- **Preconditions:** User authenticated
- **Steps:**
  1. User navigates to Wallet screen
  2. Calls GET /wallets/me
  3. Display: available balance, pending balance, total balance, profit earned
- **Postconditions:** Wallet info displayed

#### FR5.3: Deposit (Stripe)
- **Description:** User deposits funds via card or mobile payment
- **Actors:** Investor, Stripe
- **Preconditions:** User authenticated, KYC approved
- **Steps:**
  1. User navigates to /recharger-solde
  2. Selects amount and payment method (card or mobile)
  3. Initiates Stripe payment (separate from project investment)
  4. On success (via webhook):
     - Create Transaction (type = DEPOSIT, amount, status = SUCCESS)
     - Increment Wallet.balance += amount
     - Send notification "Deposit confirmed"
- **Postconditions:** Balance updated; deposit tracked

#### FR5.4: Withdrawal (Bank Transfer or Mobile)
- **Description:** User withdraws funds to bank account or mobile wallet
- **Actors:** User
- **Preconditions:** User authenticated, balance > 0
- **Steps:**
  1. User navigates to /retrait-solde
  2. Enters amount, selects method (bank transfer or mobile money)
  3. Provides RIB (Relevé d'Identité Bancaire) or mobile number
  4. Submit withdrawal request
  5. Status set to PENDING (manual admin processing)
  6. Create Transaction (type = WITHDRAWAL, status = PENDING)
- **Postconditions:** Withdrawal request submitted, awaiting admin approval

#### FR5.5: Freeze/Unfreeze Wallet (Admin)
- **Description:** Admin can freeze wallet if fraud/default suspected
- **Actors:** ADMIN_SUPER, ADMIN_FINANCIAL
- **Preconditions:** Wallet exists
- **Steps:**
  1. Admin views user details
  2. Admin clicks "Freeze Wallet"
  3. Update Wallet.isFrozen = true
  4. User cannot withdraw or invest
  5. Log action in AdminActionLog
- **Postconditions:** Wallet frozen; user restricted

---

### 2.6 Repayment Scheduling & Tracking

#### FR6.1: Auto-Generate Repayment Schedule (on Project FUNDED)
- **Description:** When project reaches 70% threshold, repayment schedule auto-created
- **Actors:** System, Backend
- **Preconditions:** Project status = ACTIVE, amountCollected ≥ 70% × fundingTarget
- **Steps:**
  1. Admin calls POST /projects/:id/authorize-disburse
  2. Check amountCollected ≥ 0.7 × fundingTarget
  3. Update Project status = FUNDED
  4. For each Investment in project:
     - Calculate repayment schedule based on durationMonths and interestRate
     - Generate RepaymentSchedule entries (monthly or custom frequency)
     - Example: 12-month schedule with monthly payments
     - principalAmount = investment.amount / 12
     - interestAmount = (investment.amount × interestRate / 100) / 12
     - dueDate = today + (month × 1)
     - status = PENDING
  5. Send notification to investor with repayment schedule
- **Postconditions:** RepaymentSchedules created; investor sees payment timeline

#### FR6.2: Track Repayment Progress
- **Description:** System tracks repayment status
- **Statuses:**
  - **PENDING:** Repayment not yet received
  - **PAID:** Payment received and processed
  - **LATE:** Due date passed, payment not received
- **Implementation:**
  - RepaymentSchedule checked daily (batch job or on-demand)
  - If today > dueDate and status = PENDING → status = LATE
  - Notifications sent to investor if payment received early (bonus interest possible)

#### FR6.3: Record Repayment
- **Description:** Admin records repayment when funds received
- **Actors:** ADMIN_FINANCIAL, Porteur (via bank transfer)
- **Preconditions:** RepaymentSchedule.status = PENDING
- **Steps:**
  1. Funds received from borrower (via bank)
  2. Admin marks RepaymentSchedule as PAID
  3. Create Transaction (type = REPAYMENT, amount = principal + interest)
  4. Calculate investor's profit, add to wallet
  5. Update Investment.expectedReturn tracking
  6. Send notification to investor ("Repayment received")
- **Postconditions:** Repayment recorded; investor balance increased

#### FR6.4: Default Handling
- **Description:** System tracks and escalates late repayments
- **Actors:** System, ADMIN_FINANCIAL, Investor
- **Preconditions:** RepaymentSchedule overdue (today > dueDate + grace period)
- **Steps:**
  1. Batch job daily identifies late schedules
  2. Mark Investment status = LATE
  3. Send escalation notifications (day 1, day 7, day 30)
  4. If > 30 days late:
     - Update Investment status = DEFAULTED
     - Update Project status = DEFAULTED
     - Admin manual review required
     - Possible legal action
  5. Admin can manually resolve (accept late payment, write-off, legal claim)
- **Postconditions:** Late/default tracked; user notified; audit logged

---

### 2.7 Notifications

#### FR7.1: In-App Notifications
- **Description:** System sends real-time notifications
- **Actors:** System, User
- **Preconditions:** Notification-triggering event occurs
- **Events:**
  - User registers (welcome)
  - KYC approved/rejected
  - Project approved/rejected
  - Investment confirmed
  - Repayment received
  - Repayment late (escalations)
  - Project funded
  - Wallet frozen
- **Steps:**
  1. Event triggered in backend
  2. Create Notification record (type = IN_APP, userId, title, message, isRead = false)
  3. Store in database (searchable, filterable)
  4. Frontend polls GET /notifications or uses WebSocket (future enhancement)
- **Postconditions:** Notification stored; user can view in app

#### FR7.2: Email Notifications (Future Integration)
- **Description:** Critical events sent via email
- **Provider:** SendGrid or Postmark
- **Events:** KYC status change, investment confirmation, repayment schedule, late payment escalation
- **Implementation:** Fire POST to notification service, which queues email

#### FR7.3: Push Notifications (Future Integration)
- **Description:** Mobile push via Firebase Cloud Messaging (FCM)
- **Events:** Investment filled, repayment reminder, project status changes
- **Implementation:** Client stores FCM token; backend sends payload

#### FR7.4: Notification Preferences
- **Description:** User can configure which notifications to receive
- **Implementation:** FR-Future (stored in user settings, checked before sending)

---

### 2.8 Commission & Subscription

#### FR8.1: Commission Collection
- **Description:** Upfront commission charged when project funded
- **Rate:** 5–8% of amountCollected
- **Actors:** System
- **Preconditions:** Project status changes to FUNDED
- **Steps:**
  1. Calculate commission: amountCollected × (commissionRate / 100)
  2. Create Commission record (projectId, commissionRate, commissionAmount)
  3. Create Transaction (type = COMMISSION, amount = commissionAmount, status = SUCCESS)
  4. Deduct from porteur's wallet or reserve in separate account
  5. Track revenue
- **Postconditions:** Commission logged; platform revenue recorded

#### FR8.2: Subscription (VIP Access) (Future)
- **Description:** Investors can subscribe for early access to exclusive projects
- **Price:** TBD
- **Features:** Priority investment access, higher limits, exclusive deals
- **Implementation:** Create Subscription record, charge monthly via Stripe, track status (ACTIVE/CANCELLED/EXPIRED)

---

### 2.9 Admin Dashboard & Reporting

#### FR9.1: Admin Summary Dashboard
- **Description:** Admin views platform KPIs
- **Actors:** ADMIN_SUPER, ADMIN_COMPLIANCE, ADMIN_FINANCIAL
- **Data:**
  - Total users by role and account status
  - Projects by status (DRAFT, PENDING_APPROVAL, ACTIVE, FUNDED, CLOSED, DEFAULTED)
  - Total funds collected vs. disbursed
  - Active investments count
  - Pending KYC count
  - Overdue/defaulted investments
  - Platform revenue (commissions)
- **Endpoint:** GET /admin/reports/summary
- **Postconditions:** KPIs displayed

#### FR9.2: Admin Action Log
- **Description:** Every admin action logged for audit trail
- **Actions Logged:**
  - KYC_APPROVE, KYC_REJECT
  - PROJECT_APPROVE, PROJECT_REJECT
  - DISBURSE_FUNDS
  - FREEZE_WALLET, UNFREEZE_WALLET
  - INVESTMENT_CONFIRM
  - Other administrative actions
- **Fields:** adminId, actionType, targetEntity, targetId, details (JSON), timestamp
- **Endpoint:** GET /admin/actions (paginated, filterable by date, actionType)
- **Postconditions:** Full audit trail available

#### FR9.3: Export Reports (CSV/PDF) (Future)
- **Description:** Admin exports detailed reports
- **Reports:**
  - User list (with KYC status)
  - Project list (with funding progress)
  - Investment list (with repayment status)
  - Transaction history
- **Format:** CSV or PDF
- **Implementation:** Generate on-demand via backend

---

### 2.10 Favorites & Bookmarks

#### FR10.1: Add Project to Favorites
- **Description:** Investor marks project as favorite
- **Actors:** Investor
- **Preconditions:** User authenticated, project exists
- **Steps:**
  1. User clicks heart icon on project card
  2. Store favorite in local state or backend (Favorite table)
  3. Visual feedback (heart fills)
- **Postconditions:** Project marked as favorite

#### FR10.2: View Favorite Projects
- **Description:** User navigates to Favorites screen
- **Actors:** Investor
- **Preconditions:** User authenticated
- **Steps:**
  1. User navigates to /projets-favoris
  2. Display all favorited projects
  3. Can remove favorites from this screen
- **Postconditions:** Favorite projects listed

---

## 3. NON-FUNCTIONAL REQUIREMENTS

### 3.1 Performance Requirements

#### NFR1.1: Response Time
- **API Endpoints:** ≤ 200ms (p95) for GET requests
- **Heavy Queries (reports, exports):** ≤ 5s
- **Stripe Webhooks:** ≤ 2s (critical for payment confirmation)
- **Implementation:**
  - Database indexing on email, userId, projectId, status
  - Pagination for list endpoints (default 20 items/page, max 100)
  - Caching (Redis) for frequently accessed data (project list, user roles)
  - Query optimization (eager loading, select specific fields)

#### NFR1.2: Throughput
- **Concurrent Users:** ≥ 1,000 simultaneous API connections
- **Peak Investment Load:** ≥ 100 investments/second (during popular project launch)
- **Scaling Strategy:**
  - Horizontal scaling via load balancer
  - Database connection pooling (PgBouncer or similar)
  - Read replicas for reporting queries
  - Message queue (RabbitMQ/Bull) for async tasks (email, notifications)

#### NFR1.3: Batch Processing
- **KYC Review Workflow:** Batch email summaries daily
- **Repayment Tracking:** Nightly batch job to flag late payments
- **Reporting:** Nightly data warehouse sync for analytics

---

### 3.2 Scalability Requirements

#### NFR2.1: Data Growth
- **Users:** Expect 100K–1M users within 2 years
- **Projects:** 1K–10K active projects
- **Investments:** 100K–1M transactions
- **Strategy:**
  - PostgreSQL partitioning by date (Transaction, RepaymentSchedule)
  - Archive old data to cold storage
  - Separate read-only replicas for analytics

#### NFR2.2: Geographic Scalability
- **Current:** Tunisia-focused
- **Future:** Expand to MENA region
- **Preparation:** Database queries support multi-currency (currently TND, design for EUR, USD future)

---

### 3.3 Security Requirements

#### NFR3.1: Authentication & Authorization
- **Auth Method:** Supabase Auth (JWT tokens with RS256 signing)
- **Token TTL:** 1 hour (access token), 7 days (refresh token)
- **Session Management:** Stateless JWT, no server-side sessions
- **Role-Based Access Control (RBAC):** Enforce on every endpoint
  - AuthMiddleware validates token, extracts roles
  - RequireRoles middleware checks endpoint permissions
  - Example: POST /projects only if user.roles includes 'PORTEUR'

#### NFR3.2: Data Encryption
- **In Transit:** HTTPS/TLS 1.3+ enforced (app and API)
- **At Rest:**
  - Database passwords hashed (Argon2 or bcrypt, if stored)
  - KYC documents encrypted in Supabase Storage (server-side encryption)
  - Sensitive fields: phone, RIB number masked in logs
- **Fields to Encrypt:** Wallet balances, transaction amounts (encrypt at database level using pgcrypto or app-level)

#### NFR3.3: API Security
- **Rate Limiting:** 100 requests/minute per user/IP (configurable via RATE_LIMIT_MAX)
- **Input Validation:** Zod schemas on all POST/PUT endpoints
- **SQL Injection Prevention:** Prisma parameterized queries (no raw SQL)
- **CORS:** Allow only frontend origins (app domain + web domain)
- **Helmet:** Security headers (CSP, X-Frame-Options, X-Content-Type-Options)
- **Webhook Verification:** Stripe webhook signature validation (mandatory)

#### NFR3.4: Audit & Logging
- **AdminActionLog:** Every admin action logged (immutable)
- **Transaction Log:** Every financial transaction immutable (double-entry bookkeeping concept)
- **Login Attempts:** Log failed logins, detect brute force (future: block after 5 failures)
- **Access Logs:** API request logs (via Morgan) with user ID, endpoint, status
- **Log Retention:** 1 year (regulatory requirement in Tunisia)

#### NFR3.5: Compliance
- **KYC/AML:** Mandatory verification before investing (implemented in FR2.3)
- **Data Residency:** User data stored in PostgreSQL hosted locally or EU (Tunisia-aware)
- **PII Protection:** GDPR-like principles (right to be forgotten not fully supported due to financial audit trail requirements)
- **2FA (Future):** Optional for admins and high-risk investors

---

### 3.4 Usability Requirements

#### NFR4.1: UI/UX
- **Language:** French (primary) + English (future)
- **Accessibility:** WCAG 2.1 AA compliance (screen reader support, color contrast)
- **Mobile-First Design:** Optimized for iOS/Android (React Native)
- **Responsive Web:** Web version supports tablet and desktop

#### NFR4.2: User Onboarding
- **Sign-up Flow:** < 5 steps, < 3 minutes to complete
- **KYC Flow:** Clear instructions, real-time validation feedback
- **First Investment:** Guided walkthrough with tooltips

---

### 3.5 Reliability & Availability

#### NFR5.1: Uptime SLA
- **Target:** 99.5% uptime (11.4 hours downtime/year allowed)
- **Maintenance Window:** 2 AM–3 AM UTC (low-traffic period)
- **Health Checks:** /health endpoint monitored every 30s

#### NFR5.2: Disaster Recovery
- **Backup Strategy:**
  - Daily automated PostgreSQL backups (full + incremental)
  - Retention: 90 days
  - Test restores monthly
  - Backup stored in separate AWS region
- **RTO (Recovery Time Objective):** 4 hours
- **RPO (Recovery Point Objective):** 1 hour (max data loss)

#### NFR5.3: Error Handling
- **API Errors:** Structured JSON responses (error, details, statusCode)
- **Graceful Degradation:** Non-critical features fail gracefully (e.g., notifications queued, not blocking investment)
- **Retry Logic:** Automatic retry for transient failures (Stripe webhooks, payment confirms)

---

### 3.6 Maintainability Requirements

#### NFR6.1: Code Quality
- **Language:** Node.js (Express) + TypeScript (frontend)
- **Code Style:** ESLint + Prettier
- **Test Coverage:** ≥ 70% for critical paths (payments, KYC, investments)
- **Documentation:** API docs (Swagger/OpenAPI), in-code comments for complex logic

#### NFR6.2: Monitoring & Observability
- **Logging:** Structured logs (JSON) with correlation IDs for request tracing
- **Metrics:** Prometheus-compatible metrics (response time, error rate, transaction count)
- **Alerting:** PagerDuty/Slack alerts for critical errors (payment failures, auth outages)
- **APM (Application Performance Monitoring):** New Relic or Datadog for tracing

#### NFR6.3: DevOps
- **CI/CD:** GitHub Actions for automated testing and deployment
- **Environments:** Dev, Staging, Production
- **Container:** Docker for backend, deployed via Kubernetes (future) or Docker Compose (current)
- **Version Control:** Git with conventional commits, semantic versioning

---

## 4. TECHNICAL CONSTRAINTS

### 4.1 Technology Stack

| Component | Choice | Rationale |
|-----------|--------|-----------|
| **Frontend (Mobile)** | React Native (Expo) | Cross-platform iOS/Android, rapid development |
| **Frontend (Web)** | React / TypeScript | Web app for admin dashboard |
| **Backend** | Node.js + Express.js | Scalable, async I/O, large ecosystem |
| **Database** | PostgreSQL | ACID compliance, complex queries (Prisma ORM) |
| **Auth** | Supabase (PostgreSQL + Auth) | Managed JWTs, easy integration, affordable |
| **Payments** | Stripe | PCI compliance, robust webhooks, international support |
| **File Storage** | Supabase Storage | Integrated with Supabase, easy access control |
| **Notifications** | Future: FCM + SendGrid | Firebase for push, SendGrid for email |

### 4.2 API Design
- **REST API:** JSON request/response
- **Versioning:** Path-based (/v1/projects) or header-based (Accept: application/vnd.seedup.v1+json)
- **Pagination:** Cursor-based or offset-based with limit
- **Rate Limiting:** Per-user token bucket (100/min default)
- **Error Responses:** Consistent format with error codes

### 4.3 Database Constraints
- **Foreign Keys:** ON DELETE CASCADE for investments/transactions (soft delete for audit trail)
- **Decimal Precision:** 14.2 for all monetary fields (supports TND with precision)
- **Indexes:**
  - User.email (unique)
  - UserRole(userId, role) (unique combined)
  - Project.status, Project.createdAt
  - Investment(projectId, investorId, status)
  - Transaction(walletId, type, status, createdAt)
  - RepaymentSchedule(investmentId, dueDate, status)
  - Notification(userId, isRead, createdAt)

### 4.4 Deployment Constraints
- **Backend Hosting:** AWS EC2 / GCP Compute / Digital Ocean (Linux, Node 18+)
- **Database Hosting:** AWS RDS PostgreSQL / Google Cloud SQL (managed, auto-backup)
- **File Storage:** Supabase Storage (hosted on AWS S3 backend)
- **CI/CD:** GitHub Actions (free tier)
- **DNS/CDN:** Cloudflare (DNS, DDoS protection)

---

## 5. EDGE CASES & EXCEPTION HANDLING

### 5.1 Payment Edge Cases

#### E1: Investment Exceeds Project Cap
- **Scenario:** Two investors simultaneously invest, pushing project total > 2M TND
- **Handling:** Use serializable transaction isolation (Prisma)
  - First investor: investment confirmed, project amount incremented
  - Second investor: investment fails with "Project max funding exceeded" (400)
  - Refund second investment via Stripe refund webhook
- **Testing:** Concurrent investment tests with race condition simulation

#### E2: Payment Intent Expires
- **Scenario:** User initiates payment intent (30-min TTL), doesn't complete within window
- **Handling:**
  - Stripe invalidates intent automatically
  - Frontend shows error "Payment expired, please try again"
  - Backend skips orphaned payment_intent (no matching investment)
- **Mitigation:** Reinitiate payment with new intent

#### E3: Duplicate Webhook Delivery
- **Scenario:** Stripe resends payment_intent.succeeded (network retry)
- **Handling:** Idempotent webhook processing
  1. Check if Investment with paymentIntentId exists + status = ACTIVE
  2. If yes, return 200 (already processed)
  3. If no, process normally
  4. Use webhook event ID as deduplication key (store in database)

#### E4: Payment Fails Mid-Processing
- **Scenario:** Stripe payment succeeds, but server crashes before confirming investment
- **Handling:**
  - Webhook retried by Stripe up to 3 days
  - Investment remains PENDING
  - Manual admin reconciliation (check Stripe dashboard for orphaned transactions)
  - Batch job periodically reconciles

---

### 5.2 KYC Edge Cases

#### E5: Document Upload Fails Mid-Stream
- **Scenario:** User uploads 10MB file, connection drops at 9MB
- **Handling:**
  - Frontend resumable upload (Tus protocol, future enhancement)
  - Current: user re-uploads entire file
  - Backend validates file size (max 2MB per file) before storage

#### E6: KYC Rejection Reasons
- **Scenario:** Document blurry, unrecognizable
- **Handling:**
  1. Admin rejects with reason (e.g., "Blurry ID, please retake")
  2. User notified
  3. User resubmits new documents
  4. KYC status remains PENDING, awaiting admin re-review

#### E7: User Deletes Account with Active Investments
- **Scenario:** Investor requests account deletion, but has active investments earning interest
- **Handling:** (Future, currently not implemented)
  - Prevent deletion if active investments or pending repayments
  - Require admin approval for deletion
  - Or soft-delete user (mark as deleted, retain data for audit)

---

### 5.3 Project & Investment Edge Cases

#### E8: Project Reaches Funding Goal Mid-Day
- **Scenario:** Project funded, but more investors try to invest
- **Handling:**
  1. Investor initiates payment for 500 TND
  2. During payment, project amount hits 2M TND cap
  3. Stripe payment succeeds (before project cap check)
  4. Backend checks cap during investment confirmation (webhook)
  5. Investment fails: "Project funding cap exceeded"
  6. Refund triggered via Stripe (type: payment_refund or full refund)
  7. Investor notified

#### E9: Project Deadline Passes, Not Fully Funded
- **Scenario:** Project deadline (e.g., June 30) passes with only 60% funding
- **Handling:** (Future batch job)
  1. Nightly job checks deadlines
  2. If amountCollected < minimumThreshold (70%), trigger refund
  3. All investments marked as CANCELLED
  4. Refund each investor via Stripe refund
  5. Project status = CLOSED (unfunded)
  6. Porteur notified

#### E10: Porteur Attempts to Change Project Terms After Funding Starts
- **Scenario:** Project ACTIVE, porteur tries to edit fundingTarget or interestRate
- **Handling:**
  - Backend prevents edits once status ≠ DRAFT
  - Return 403 "Cannot edit active project"
  - Porteur must create new project or contact admin for amendment

---

### 5.4 Wallet & Repayment Edge Cases

#### E11: Investor Withdraws Before Repayment Matures
- **Scenario:** Investment earning interest, investor requests early withdrawal
- **Handling:** (Policy TBD)
  - Option A: Block withdrawal if active investments exist
  - Option B: Calculate pro-rata interest, allow partial withdrawal
  - Current: Not implemented, future feature

#### E12: Porteur Defaults on Repayment, Goes Bankrupt
- **Scenario:** Investor expects 1,000 TND repayment, porteur unable to pay
- **Handling:**
  1. Repayment marked LATE (after grace period)
  2. Investment status = DEFAULTED
  3. Investor notified (escalation emails)
  4. Admin manual review
  5. Possible legal action / collateral seizure (external to system)
  6. Write-off recorded if unrecoverable

#### E13: Wallet Frozen, Investor Tries to Invest
- **Scenario:** Admin freezes wallet due to suspected fraud, investor attempts investment
- **Handling:**
  1. Investor clicks "Invest" on project
  2. Backend checks Wallet.isFrozen = true
  3. Return 403 "Your wallet is currently frozen. Contact support."
  4. Investment blocked

#### E14: Currency Mismatch (Future)
- **Scenario:** Platform expands to multiple currencies (TND, EUR, USD)
- **Handling:** (Design for future)
  - Wallet has currency field
  - Projects specify currency
  - Investment must match project currency
  - Exchange rate conversions handled at withdraw time

---

### 5.5 Concurrency & Data Consistency Edge Cases

#### E15: Race Condition in Wallet Balance Update
- **Scenario:** User deposits 1,000 TND, simultaneously invests 1,500 TND
- **Handling:** Database transaction isolation
  - Deposit transaction: SELECT balance FOR UPDATE, increment, COMMIT
  - Investment transaction: SELECT balance FOR UPDATE, check sufficient funds, decrement, COMMIT
  - Serializable isolation level ensures ordering (one succeeds, other fails)

#### E16: Admin Approves KYC & Investor Invests Simultaneously
- **Scenario:** KYC approval in progress, investor initiates investment
- **Handling:**
  - Investment request checks KYC status: if PENDING, block (403)
  - KYC approval commits first, investor retries and succeeds

---

### 5.6 Admin & Compliance Edge Cases

#### E17: Admin Action Log Tampering (Security)
- **Scenario:** Malicious admin edits AdminActionLog to hide fraudulent activity
- **Handling:** (Prevention)
  - AdminActionLog is append-only (no UPDATE/DELETE on existing records)
  - Database trigger prevents modifications
  - Logs exported to immutable external audit service (future)

#### E18: Multiple Admins Reviewing Same KYC
- **Scenario:** Two compliance admins review same KYC, both try to approve
- **Handling:**
  - First approval succeeds, KYC.status = APPROVED
  - Second approval is idempotent (already approved, return success)

#### E19: Bulk User Suspension
- **Scenario:** Admin suspects fraud ring, wants to freeze 100 wallets
- **Handling:** (Batch operation)
  - Admin uploads CSV of user IDs
  - Backend iterates, freezes each wallet
  - Logs each action
  - Notifications sent in batch (queued)

---

### 5.7 Notification & Communication Edge Cases

#### E20: User Deletes Notification Before Reading
- **Scenario:** Notification created, user deletes it, system tries to mark as read
- **Handling:**
  - Client-side: disable read action if already deleted
  - Backend: POST /notifications/:id/read checks if exists, returns 404 gracefully

#### E21: Email Service Down
- **Scenario:** SendGrid temporarily unavailable during KYC approval
- **Handling:** (Async queuing)
  - Email enqueued in message queue (Bull/RabbitMQ)
  - Retry with exponential backoff (5 retries over 24h)
  - Admin dashboard shows queued emails
  - System doesn't block KYC approval

---

## 6. FUTURE ENHANCEMENTS (Out of Scope v1.0)

1. **Advanced Features:**
   - Project equity crowdfunding (shareholding, not just debt)
   - Secondary market for investments (trading platforms)
   - Automated portfolio management
   - Robo-advisor for investment recommendations

2. **Payment Integrations:**
   - Local Tunisian payment gateways (Attijari, Boursorama APIs)
   - Crypto payment option (USDT, Bitcoin)
   - BNPL (Buy Now, Pay Later) for projects

3. **Analytics & AI:**
   - Predictive defaults (machine learning model)
   - Fraud detection
   - Investment recommendation engine

4. **Mobile Enhancements:**
   - Biometric authentication (Face ID, fingerprint)
   - Offline-first functionality
   - Dark mode

5. **Regulatory:**
   - GDPR compliance (right to deletion, export)
   - Open Banking integration (PSD2)
   - Central bank reporting (automated regulatory filings)

---

## 7. DEFINITIONS & ACRONYMS

| Term | Definition |
|------|-----------|
| **KYC** | Know Your Customer (identity verification) |
| **AML** | Anti-Money Laundering |
| **JWT** | JSON Web Token |
| **RBAC** | Role-Based Access Control |
| **API** | Application Programming Interface |
| **RTO** | Recovery Time Objective |
| **RPO** | Recovery Point Objective |
| **SLA** | Service Level Agreement |
| **TND** | Tunisian Dinar (currency) |
| **RIB** | Relevé d'Identité Bancaire (bank account info) |
| **CIN** | Carte d'Identité Nationale (national ID) |
| **Porteur** | Project owner / borrower |
| **Investor** | Lender / equity crowdfunder |

---

## 8. APPROVAL & VERSION HISTORY

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| 1.0 | 2026-02-13 | SeedUp Team | Initial SRS: 10 core FRs, 6 NFRs, 21 edge cases |

---

**End of SRS Document**
