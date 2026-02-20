# SeedUp Admin Dashboard - Quick Start Guide

## Getting the Dashboard Running (5 minutes)

### Step 1: Install Dependencies
```bash
cd c:\Users\namis\Desktop\seedup\dashboard
npm install
```

This will install all required packages:
- React 18, React DOM, React Router
- TanStack Query (React Query) for data fetching
- Axios for API calls
- Recharts for analytics charts
- Lucide React for icons
- And development dependencies

### Step 2: Start the Dashboard

**Make sure your backend is running first!**
```bash
# In a new terminal, from the dashboard folder
npm run dev
```

The dashboard will automatically open at `http://localhost:5173`

### Step 3: Login
- Use any email and password to log in (demo mode)
- The dashboard will redirect you to the main page

## Dashboard Features

### 📊 Main Dashboard
- Real-time KPIs and statistics
- Platform growth charts
- Quick access to all admin functions
- 6 key metrics: Users, Projects, Funded Amount, Pending KYC, Suspended Users, Commission

### 👤 KYC Management
- Review pending KYC applications
- Approve or reject user verification documents
- Add rejection reasons for compliance
- Track KYC status per user

### 📋 Projects Management
- View all crowdfunding projects
- Filter by status (PENDING_APPROVAL, ACTIVE, FUNDED, DRAFT)
- See funding progress with visual progress bars
- Approve projects for funding
- Disburse funds when projects reach target

### 💰 Investments
- Track all platform investments
- Filter by status (PENDING, ACTIVE, REPAID, LATE, DEFAULTED)
- View investor and project details
- Monitor investment amounts and dates

### 🏦 Wallets
- Monitor user wallet balances
- View pending balances (escrow)
- Freeze wallets for suspended users
- Unfreeze wallets when needed

### 📈 Reports & Analytics
- Project status distribution pie chart
- Investment status analytics
- User growth trends over time
- Revenue tracking

### 👥 Users Management
- Manage all platform users (admin only)
- Suspend/activate user accounts
- View user roles and permissions
- Track user KYC status

### 🔐 Audit Logs
- Track all admin actions
- Append-only compliance audit trail
- Filter by admin, action, or target
- Timestamp on every action

## Project Structure

```
dashboard/
├── src/
│   ├── components/          # UI components
│   │   ├── Sidebar.tsx      # Navigation menu
│   │   ├── Layout.tsx       # Main layout wrapper
│   │   ├── DataTable.tsx    # Sortable data table
│   │   ├── Button.tsx       # Action buttons
│   │   ├── Modal.tsx        # Modal dialogs
│   │   ├── Badge.tsx        # Status badges
│   │   └── ProtectedRoute.tsx # Auth guard
│   ├── pages/               # Page components
│   │   ├── Login.tsx        # Login page
│   │   ├── Dashboard.tsx    # Main dashboard
│   │   ├── KycManagement.tsx
│   │   ├── ProjectsManagement.tsx
│   │   ├── Investments.tsx
│   │   ├── Wallets.tsx
│   │   ├── Reports.tsx
│   │   ├── Users.tsx
│   │   └── AuditLogs.tsx
│   ├── services/
│   │   └── api.ts           # API communication layer
│   ├── contexts/
│   │   └── authStore.ts     # Auth state management
│   ├── types/
│   │   └── index.ts         # TypeScript interfaces
│   ├── utils/
│   │   └── helpers.ts       # Utility functions
│   ├── styles/              # CSS stylesheets
│   ├── App.tsx              # Main app & routing
│   └── main.tsx             # Entry point
├── public/
│   └── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
└── .eslintrc.json
```

## API Integration

The dashboard connects to your backend API at `http://localhost:3000`. All requests include:
- JWT token from localStorage
- Proper error handling
- 401 redirect on unauthorized access

### Key Endpoints Used

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/health` | GET | Check API health |
| `/admin/reports/summary` | GET | Dashboard statistics |
| `/kyc` | GET | List pending KYC |
| `/kyc/{id}/approve` | POST | Approve KYC |
| `/kyc/{id}/reject` | POST | Reject KYC |
| `/projects` | GET | List projects |
| `/projects/{id}/approve` | POST | Approve project |
| `/projects/{id}/disburse` | POST | Disburse funds |
| `/investments` | GET | List investments |
| `/wallets` | GET | List wallets |
| `/wallets/{id}/freeze` | POST | Freeze wallet |
| `/wallets/{id}/unfreeze` | POST | Unfreeze wallet |
| `/users` | GET | List users |
| `/users/{id}/suspend` | POST | Suspend user |
| `/users/{id}/activate` | POST | Activate user |
| `/admin/actions` | GET | Audit logs |

## Running Both Backend & Dashboard

### Terminal 1: Backend
```bash
cd backend
npm run dev
# Runs on http://localhost:3000
```

### Terminal 2: Dashboard
```bash
cd dashboard
npm run dev
# Runs on http://localhost:5173
```

Both will run simultaneously!

## Environment Configuration

The `.env.local` file controls the API connection:
```
VITE_API_URL=http://localhost:3000
VITE_APP_NAME=SeedUp Admin Dashboard
```

Change `VITE_API_URL` if your backend runs on a different port.

## Available Commands

```bash
npm run dev        # Start development server (auto-opens browser)
npm run build      # Build for production (creates dist/ folder)
npm run preview    # Preview production build locally
npm run lint       # Check code quality with ESLint
```

## Role-Based Access Control

The dashboard respects backend roles:

- **ADMIN_SUPER**: Full access to everything
- **ADMIN_COMPLIANCE**: KYC & Project management
- **ADMIN_FINANCIAL**: Investments, Wallets, Reports

The sidebar automatically shows only features available to your role.

## Common Tasks

### Approve a KYC Application
1. Go to "KYC Management"
2. Click "Review" on a pending application
3. Click "Approve KYC"
4. Confirm

### Activate a Project
1. Go to "Projects"
2. Filter by "Pending Approval"
3. Click "Details"
4. Click "Approve Project"

### Freeze a User's Wallet
1. Go to "Wallets"
2. Click "Freeze" button (or "Manage")
3. Confirm in modal

### View Platform Growth
1. Go to "Reports & Analytics"
2. Charts show user growth, project stats, investment trends

## Troubleshooting

### Dashboard won't connect to backend
- Ensure backend is running on `http://localhost:3000`
- Check browser console for error messages
- Verify `.env.local` has correct `VITE_API_URL`

### Login not working
- Try clearing browser localStorage: Open DevTools → Application → Local Storage → Clear
- Try any email/password (demo mode)

### Dashboard is blank
- Check browser console for errors
- Make sure all dependencies installed: `npm install`
- Try hard refresh: Ctrl+Shift+R (or Cmd+Shift+R on Mac)

### Tables showing "No data available"
- Make sure backend is running
- Check backend has seeded data
- Check browser network tab in DevTools for API errors

## Architecture Highlights

### Component Structure
- **Presentational Components**: Button, Badge, Card, Modal, DataTable
- **Page Components**: Dashboard, KYC, Projects, etc.
- **Layout Components**: Sidebar, MainLayout
- **Special Components**: ProtectedRoute for auth

### State Management
- **Authentication**: Zustand store with localStorage persistence
- **API Data**: TanStack Query (React Query) with caching
- **UI State**: React hooks (useState, useQuery, useMutation)

### Styling
- **CSS-in-JS**: No runtime overhead
- **CSS Variables**: Consistent theming via CSS custom properties
- **Responsive**: Mobile-first design approach
- **Animations**: Smooth transitions and entrance animations

### API Integration
- **Axios Instance**: Centralized in `services/api.ts`
- **Request Interceptors**: Auto-inject JWT token
- **Response Interceptors**: Auto-logout on 401
- **Type Safety**: Full TypeScript with interface definitions

## Next Steps

1. ✅ Start the dashboard: `npm run dev`
2. ✅ Log in to the admin panel
3. ✅ Explore each section
4. ✅ Review your backend API to ensure all endpoints are implemented
5. ✅ Customize the dashboard styling as needed

## Support

- Backend should run on port 3000
- Dashboard runs on port 5173
- All API endpoints must return JSON responses
- Token should be stored in localStorage with key `admin_token`

## Production Deployment

When ready to deploy:

```bash
# Build the dashboard
npm run build

# This creates a `dist/` folder with optimized production code
# Deploy the `dist/` folder to your web server
# Configure CORS and HTTPS as needed
```

Happy administering! 🚀
