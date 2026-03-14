# SeedUp Web Platform

A comprehensive web platform for the SeedUp crowdfunding ecosystem, featuring public website, investor dashboard, project owner dashboard, and admin control panel.

## 🚀 Features

### Public Website
- **Landing Page**: Mission showcase, statistics, testimonials
- **Projects Marketplace**: Advanced filtering, search, and sorting
- **Project Detail Pages**: Complete project information, investment interface

### Investor Dashboard
- Portfolio overview with analytics
- Investment tracking and ROI monitoring
- Wallet management (deposit/withdraw)
- KYC verification
- Risk profile management

### Project Owner Dashboard
- Project creation and management
- Funding progress tracking
- Investor communication
- Document management

### Admin Dashboard
- Platform analytics and metrics
- User management and KYC approval
- Project approval workflow
- Risk scoring and assignment
- Financial controls and reporting
- Audit logs

## 🛠 Tech Stack

- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: shadcn/ui
- **State Management**: Zustand + React Query
- **Charts**: Recharts
- **Forms**: React Hook Form + Zod
- **Animations**: Framer Motion
- **Icons**: Lucide React

## 📦 Installation

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## 🔧 Configuration

Create a `.env.local` file:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000
NEXT_PUBLIC_APP_URL=http://localhost:3001
```

## 🌐 Routes

### Public Routes
- `/` - Landing page
- `/projects` - Projects marketplace
- `/projects/[id]` - Project detail page
- `/login` - Authentication
- `/register` - User registration

### Protected Routes
- `/dashboard` - Role-based dashboard redirect
- `/investor/*` - Investor dashboard
- `/owner/*` - Project owner dashboard
- `/admin/*` - Admin control panel

## 🔐 Authentication

The platform uses JWT-based authentication with role-based access control:
- `INVESTOR` - Can browse and invest in projects
- `PORTEUR` - Can create and manage projects
- `ADMIN_SUPER` - Full platform access
- `ADMIN_COMPLIANCE` - KYC and project approval
- `ADMIN_FINANCIAL` - Financial operations

## 🏗 Project Structure

```
web/
├── src/
│   ├── app/                  # Next.js App Router pages
│   │   ├── (public)/        # Public pages (no auth)
│   │   ├── (dashboard)/     # Protected dashboard pages
│   │   │   ├── investor/
│   │   │   ├── owner/
│   │   │   └── admin/
│   ├── components/          # React components
│   │   ├── ui/             # shadcn/ui components
│   │   ├── public/         # Public website components
│   │   └── dashboard/      # Dashboard components
│   ├── lib/                # Utilities and configs
│   │   ├── api/           # API integration
│   │   ├── auth/          # Authentication
│   │   └── utils/         # Helper functions
│   ├── hooks/             # Custom React hooks
│   ├── types/             # TypeScript types
│   └── styles/            # Global styles
├── public/                # Static assets
└── [config files]
```

## 🎨 Design System

The platform follows a fintech-inspired design system with:
- Clean, professional typography
- Trust-driven color palette
- Eco-friendly accent (green) for sustainability highlight
- Responsive layouts for all screen sizes
- Subtle animations for enhanced UX

## 📊 Compliance Features

- Terms acceptance workflow
- Risk warning before investments
- Investment limit validation
- Transparent fee breakdown
- Complete audit trail
- KYC verification process

## 🔒 Security

- CSRF protection
- Input sanitization
- Rate limiting
- Encrypted authentication
- Role-based access control
- Secure API communication

## 📈 Analytics

The admin dashboard provides:
- Real-time platform metrics
- User growth analytics
- Project performance tracking
- Risk distribution analysis
- Revenue reporting
- Default rate monitoring

## 🧪 Testing

```bash
# Run type checking
npm run type-check

# Run linting
npm run lint
```

## ✅ Implementation Status

### Completed Components
✅ Complete project scaffolding with Next.js 14  
✅ TypeScript configuration with strict mode  
✅ Tailwind CSS with custom design system  
✅ Full API integration layer (8 modules, 50+ endpoints)  
✅ Authentication store with Zustand  
✅ Protected routes with role-based access  
✅ Landing page with 6 sections (Hero, Stats, How It Works, Featured Projects, Testimonials, CTA)  
✅ Projects marketplace with advanced filtering  
✅ Authentication pages (Login, Register)  
✅ Investor dashboard overview  
✅ Project owner dashboard overview  
✅ Admin dashboard overview  
✅ Reusable components (ProjectCard, Header, Footer, Sidebar, etc.)  
✅ Utility helpers (25+ formatting & validation functions)  
✅ React Query setup for server state  
✅ Environment configuration  

### Next Steps (To Be Implemented)
🔲 Project detail page with investment interface  
🔲 Admin management pages (users, projects, KYC approval)  
🔲 Owner project creation form  
🔲 Investor wallet management page  
🔲 KYC submission form  
🔲 Stripe payment integration  
🔲 Real-time notifications  
🔲 File upload functionality  
🔲 Charts and analytics  
🔲 Email notifications  
🔲 Unit and E2E tests  

## 📚 Documentation

- [INSTALLATION.md](./INSTALLATION.md) - Complete installation and setup guide
- [DEPLOYMENT.md](./DEPLOYMENT.md) - Production deployment instructions

## 📝 License

Private - SeedUp Platform

## 🤝 Contributing

This is a private project. For questions or access, contact the development team.

---

**Version:** 1.0.0  
**Status:** Core Infrastructure Complete ✅  
**Last Updated:** 2024  

Made with ❤️ for Tunisia's ecological future 🌱
