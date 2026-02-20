# SeedUp Admin Dashboard

A comprehensive admin dashboard for managing the SeedUp crowdfunding platform. Built with React 18, TypeScript, Vite, and modern web technologies.

## Features

### Dashboard Overview
- Real-time statistics and KPIs
- Platform growth analytics
- User activity monitoring
- Revenue tracking

### KYC Management
- Review pending KYC applications
- Approve/reject user verification documents
- Admin audit logging
- User compliance tracking

### Project Management
- Browse all crowdfunding projects
- Approve projects for funding
- Track funding progress
- Manage project lifecycle (DRAFT → FUNDED → CLOSED)
- Disburse funds to projects

### Investment Tracking
- Monitor all platform investments
- Track investment status
- Filter by status (PENDING, ACTIVE, REPAID, LATE, DEFAULTED)
- View investment details

### Wallet Management
- Monitor user wallet balances
- Track pending balances (escrow)
- Freeze/unfreeze wallets
- View transaction history

### User Management
- Manage user accounts (admin only)
- Suspend/activate users
- View user roles and permissions
- Track user status

### Reports & Analytics
- Project status distribution
- Investment status analytics
- User growth trends
- Platform revenue analytics
- Custom report generation

### Audit Logs
- Track all admin actions
- Append-only audit trail
- Compliance reporting
- User activity tracking

## Tech Stack

- **Frontend Framework:** React 18 + TypeScript
- **Build Tool:** Vite
- **State Management:** Zustand + TanStack Query
- **Routing:** React Router v6
- **UI Components:** Custom built + Lucide Icons
- **Charts:** Recharts
- **HTTP Client:** Axios
- **Styling:** CSS3 with CSS Variables

## Getting Started

### Prerequisites
- Node.js 16+
- npm or yarn
- Backend API running on `http://localhost:3000`

### Installation

1. Navigate to dashboard directory
```bash
cd dashboard
```

2. Install dependencies
```bash
npm install
```

3. Configure environment
```bash
cp .env.example .env.local
# Edit .env.local with your API URL
```

4. Start development server
```bash
npm run dev
```

The dashboard will open at `http://localhost:5173`

### Build for Production
```bash
npm run build
```

## Project Structure

```
dashboard/
├── src/
│   ├── components/        # Reusable UI components
│   │   ├── Sidebar.tsx
│   │   ├── Layout.tsx
│   │   ├── DataTable.tsx
│   │   ├── Button.tsx
│   │   ├── Modal.tsx
│   │   ├── Badge.tsx
│   │   ├── Card.tsx
│   │   ├── StatCard.tsx
│   │   └── ProtectedRoute.tsx
│   ├── pages/            # Page components
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── KycManagement.tsx
│   │   ├── ProjectsManagement.tsx
│   │   ├── Investments.tsx
│   │   ├── Wallets.tsx
│   │   ├── Reports.tsx
│   │   ├── Users.tsx
│   │   └── AuditLogs.tsx
│   ├── services/         # API communication
│   │   └── api.ts
│   ├── contexts/         # Global state management
│   │   └── authStore.ts
│   ├── types/            # TypeScript types
│   │   └── index.ts
│   ├── utils/            # Utility functions
│   │   └── helpers.ts
│   ├── styles/           # CSS stylesheets
│   │   ├── globals.css
│   │   ├── layout.css
│   │   ├── sidebar.css
│   │   ├── button.css
│   │   ├── modal.css
│   │   ├── table.css
│   │   ├── badge.css
│   │   ├── card.css
│   │   ├── pages.css
│   │   ├── auth.css
│   │   ├── statcard.css
│   │   └── components.css
│   ├── App.tsx           # Main app component
│   └── main.tsx          # Entry point
├── public/
│   └── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
└── README.md
```

## API Integration

The dashboard communicates with the SeedUp backend API. Make sure the backend is running on the configured URL (default: `http://localhost:3000`).

### Authentication
- JWT tokens stored in localStorage
- Automatic token injection in all requests
- Auto-logout on 401 Unauthorized

### Key API Endpoints
- `GET /health` - Health check
- `GET /admin/reports/summary` - Dashboard stats
- `GET /kyc` - Pending KYC applications
- `POST /kyc/{userId}/approve` - Approve KYC
- `POST /kyc/{userId}/reject` - Reject KYC
- `GET /projects` - List projects
- `POST /projects/{id}/approve` - Approve project
- `POST /projects/{id}/disburse` - Disburse funds
- `GET /investments` - List investments
- `GET /wallets` - List wallets
- `POST /wallets/{userId}/freeze` - Freeze wallet
- `POST /wallets/{userId}/unfreeze` - Unfreeze wallet
- `GET /users` - List users
- `POST /users/{id}/suspend` - Suspend user
- `POST /users/{id}/activate` - Activate user
- `GET /admin/actions` - Audit logs

## Features by Admin Role

### ADMIN_SUPER
- Access to all features
- User management
- System configuration
- Audit log access

### ADMIN_COMPLIANCE
- KYC management
- Project approval/rejection
- User compliance tracking

### ADMIN_FINANCIAL
- Investment tracking
- Wallet management
- Payment reconciliation
- Financial reports

## Development

### Available Scripts

```bash
npm run dev      # Start development server
npm run build    # Build for production
npm run preview  # Preview production build
npm run lint     # Run ESLint
```

### Code Style
- TypeScript strict mode enabled
- ESLint configuration included
- Consistent formatting with CSS variables

## Component Development

### Creating a New Page

1. Create component in `src/pages/`
2. Add route in `src/App.tsx`
3. Add menu item in `src/components/Sidebar.tsx` (if needed)
4. Create styles in `src/styles/`

### Creating a New Component

1. Create component in `src/components/`
2. Create corresponding CSS in `src/styles/`
3. Export from component and import in pages as needed

## Performance Optimizations

- Query caching with TanStack Query (5-minute stale time)
- Lazy route loading
- Code splitting with Vite
- Optimized re-renders with React hooks
- CSS-in-JS prevented, using CSS files for better performance

## Security

- JWT authentication with Supabase
- CORS configured for backend communication
- Protected routes require authentication
- Role-based access control (RBAC)
- XSS protection with React's built-in sanitization

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+

## Troubleshooting

### API Connection Issues
1. Verify backend is running on `http://localhost:3000`
2. Check `VITE_API_URL` in `.env.local`
3. Check browser console for CORS errors

### Authentication Issues
1. Clear localStorage: `localStorage.clear()`
2. Log in again
3. Check token in browser DevTools → Application → Local Storage

### Build Issues
1. Delete `node_modules` and `dist`
2. Run `npm install` and `npm run build` again

## Future Enhancements

- Real-time notifications with WebSocket
- Advanced filtering and search
- Bulk operations
- Custom report builder
- Email notifications for admins
- Dark mode support
- Mobile responsive improvements
- Two-factor authentication

## License

Proprietary - SeedUp Platform

## Support

For issues or questions, contact the development team at dev@seedup.com
