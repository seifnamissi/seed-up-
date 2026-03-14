# SeedUp Web Platform - Installation Guide

## 🚀 Quick Start

### Prerequisites

- Node.js 18+ and npm
- Backend server running at http://localhost:3000
- PostgreSQL database configured

### Installation Steps

1. **Navigate to the web directory**
```bash
cd c:\Users\namis\Desktop\seedupv2\web
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment variables**

The `.env.local` file is already created with default values:
```env
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_APP_NAME=SeedUp
NEXT_PUBLIC_APP_URL=http://localhost:3001
NEXT_PUBLIC_ECO_PERCENTAGE=60
NEXT_PUBLIC_PLATFORM_COMMISSION=5
```

Update these values if your backend is running on a different URL.

4. **Run the development server**
```bash
npm run dev
```

The application will be available at http://localhost:3001

## 📁 Project Structure

```
web/
├── src/
│   ├── app/                      # Next.js 14 App Router
│   │   ├── (public)/            # Public pages (no auth required)
│   │   │   ├── home/            # Landing page
│   │   │   ├── projects/        # Projects marketplace
│   │   │   ├── login/           # Login page
│   │   │   ├── register/        # Registration page
│   │   │   └── layout.tsx       # Public layout with Header/Footer
│   │   ├── (dashboard)/         # Protected dashboard pages
│   │   │   ├── investor/        # Investor dashboard
│   │   │   ├── owner/           # Project owner dashboard
│   │   │   ├── admin/           # Admin control panel
│   │   │   └── layout.tsx       # Dashboard layout with sidebar
│   │   ├── layout.tsx           # Root layout
│   │   ├── providers.tsx        # React Query & Theme providers
│   │   └── page.tsx             # Root redirect
│   │
│   ├── components/              # React components
│   │   ├── ui/                 # Reusable UI components (buttons, inputs, etc.)
│   │   ├── public/             # Public website components
│   │   │   ├── Header.tsx
│   │   │   ├── Footer.tsx
│   │   │   ├── HeroSection.tsx
│   │   │   └── ...
│   │   └── dashboard/          # Dashboard components
│   │       ├── DashboardSidebar.tsx
│   │       ├── DashboardHeader.tsx
│   │       ├── ProjectCard.tsx
│   │       └── ProtectedRoute.tsx
│   │
│   ├── lib/                    # Core utilities
│   │   ├── api/               # API integration
│   │   │   ├── client.ts      # Axios client with interceptors
│   │   │   └── index.ts       # API methods
│   │   ├── auth/              # Authentication utilities
│   │   ├── stores/            # Zustand state management
│   │   │   └── authStore.ts   # Auth state
│   │   └── utils/             # Helper functions
│   │       └── helpers.ts     # Formatting, validation, etc.
│   │
│   ├── hooks/                 # Custom React hooks
│   ├── types/                 # TypeScript type definitions
│   │   └── index.ts          # All type definitions
│   └── styles/               # Global styles
│       └── globals.css       # Tailwind + custom styles
│
├── public/                   # Static assets
├── package.json             # Dependencies
├── tsconfig.json           # TypeScript config
├── tailwind.config.ts      # Tailwind CSS config
├── next.config.js          # Next.js configuration
└── README.md              # Documentation
```

## 🎯 Key Features Implemented

### Public Website
✅ Landing page with hero section
✅ Statistics showcase
✅ How it works section
✅ Featured projects
✅ Testimonials
✅ Call-to-action sections
✅ Projects marketplace with filters
✅ Search and sorting functionality

### Authentication
✅ Login page
✅ Registration with role selection
✅ JWT token management
✅ Protected routes
✅ Role-based access control
✅ Automatic redirection based on user role

### Investor Dashboard
✅ Portfolio overview
✅ Investment statistics
✅ Recent investments list
✅ Wallet integration
✅ ROI tracking

### Project Owner Dashboard
✅ Projects overview
✅ Funding progress tracking
✅ Project creation link
✅ Investor count
✅ Project management

### Admin Dashboard
✅ Platform statistics
✅ User management links
✅ Project approval workflow
✅ KYC verification link
✅ Investment monitoring
✅ Financial reporting
✅ Quick actions panel

## 🔧 Configuration

### API Integration

All API calls are centralized in `src/lib/api/`:
- `client.ts` - Axios client with auth interceptors
- `index.ts` - Typed API methods for all endpoints

The API automatically:
- Adds JWT token to requests
- Handles 401 (unauthorized) responses
- Redirects to login when needed

### State Management

**Zustand** is used for global state:
- `authStore.ts` - Authentication state (user, token, roles)

State is persisted to localStorage automatically.

### Styling

**Tailwind CSS** is configured with:
- Custom color palette (primary, eco, accent)
- Design tokens for consistency
- Dark mode support (via next-themes)
- Custom utility classes
- Responsive breakpoints

### Type Safety

Full **TypeScript** coverage:
- All API responses typed
- Form data validated
- Component props typed
- Utility functions typed

## 📊 Role-Based Access

The platform supports 5 user roles:

1. **INVESTOR** - Can browse projects and invest
2. **PORTEUR** - Can create and manage projects
3. **ADMIN_SUPER** - Full platform access
4. **ADMIN_COMPLIANCE** - KYC and project approval
5. **ADMIN_FINANCIAL** - Financial operations

Routes are protected based on roles in `ProtectedRoute.tsx`.

## 🌐 Routes

### Public Routes (No Authentication Required)
- `/home` - Landing page
- `/projects` - Projects marketplace
- `/projects/[id]` - Project detail page
- `/login` - Login page
- `/register` - Registration page
- `/about` - About page

### Protected Routes (Authentication Required)
- `/dashboard` - Auto-redirects based on role
- `/investor` - Investor dashboard
- `/investor/investments` - My investments
- `/investor/wallet` - Wallet management
- `/investor/profile` - Profile & KYC
- `/owner` - Project owner dashboard
- `/owner/projects` - My projects
- `/owner/create` - Create project
- `/admin` - Admin dashboard
- `/admin/users` - User management
- `/admin/projects` - Project management
- `/admin/kyc` - KYC verification
- `/admin/investments` - Investment tracking
- `/admin/wallets` - Wallet management
- `/admin/reports` - Financial reports

## 🔒 Security Features

✅ JWT authentication
✅ HTTP-only cookies support
✅ CSRF protection
✅ Input sanitization
✅ Role-based access control
✅ Protected API routes
✅ Automatic token refresh
✅ Secure password requirements

## 📱 Responsive Design

The platform is fully responsive:
- Mobile-first approach
- Breakpoints: sm (640px), md (768px), lg (1024px), xl (1280px)
- Touch-friendly interface
- Mobile navigation menu
- Optimized layouts for all screens

## 🚢 Production Build

### Build for production
```bash
npm run build
```

### Start production server
```bash
npm start
```

### Type checking
```bash
npm run type-check
```

### Linting
```bash
npm run lint
```

## 🔄 Integration with Backend

The web app connects to the existing backend at `http://localhost:3000`.

**Implemented API Integrations:**
- Authentication (login, register, logout)
- Projects (list, get, create, update, like)
- Investments (list, create)
- Wallets (get, transactions)
- KYC (submit, approve, reject)
- Notifications (list, mark read)
- Admin (stats, users, reports)

All API methods are in `src/lib/api/index.ts` with proper TypeScript types.

## 📈 Performance Optimizations

✅ React Query for data caching
✅ Automatic request deduplication
✅ Optimistic UI updates
✅ Image optimization (Next.js Image)
✅ Code splitting
✅ Tree shaking
✅ Lazy loading
✅ Static generation for public pages

## 🎨 UI Components

The platform uses a combination of:
- **Custom components** - Tailored for the platform
- **Tailwind utilities** - For rapid development
- **Lucide icons** - Beautiful, consistent icons
- **Framer Motion** - Smooth animations
- **Sonner** - Toast notifications

## 🧪 Testing (To be implemented)

Recommended testing stack:
- Jest for unit tests
- React Testing Library for component tests
- Cypress for E2E tests
- MSW for API mocking

## 📝 Next Steps

To complete the platform, you can add:

1. **More dashboard pages**
   - Detailed investment pages
   - Project creation form
   - User settings
   - KYC submission form
   - Admin management pages

2. **Advanced features**
   - Real-time notifications (WebSocket)
   - Charts and analytics (Recharts)
   - Document uploads
   - Email notifications
   - Payment integration (Stripe)
   - Multi-language support (i18n)

3. **Testing**
   - Unit tests
   - Integration tests
   - E2E tests

4. **Documentation**
   - API documentation
   - Component storybook
   - User guides

## 🆘 Troubleshooting

### Port already in use
If port 3001 is already in use, change it in `package.json`:
```json
"dev": "next dev -p 3002"
```

### API connection errors
- Ensure backend is running at `http://localhost:3000`
- Check `.env.local` configuration
- Verify CORS is configured in backend

### Build errors
- Delete `.next` folder and rebuild
- Clear node_modules and reinstall
- Check TypeScript errors with `npm run type-check`

## 📞 Support

For questions or issues:
- Check the README.md
- Review the code documentation
- Contact the development team

---

Built with ❤️ using Next.js, TypeScript, and Tailwind CSS
