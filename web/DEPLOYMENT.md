# SeedUp Web Platform - Deployment Guide

## 🌐 Deployment Options

### Option 1: Vercel (Recommended for Next.js)

1. **Install Vercel CLI**
```bash
npm i -g vercel
```

2. **Login to Vercel**
```bash
vercel login
```

3. **Deploy**
```bash
cd c:\Users\namis\Desktop\seedupv2\web
vercel
```

4. **Configure Environment Variables**

In Vercel dashboard, add:
- `NEXT_PUBLIC_API_URL` - Your production API URL
- `NEXT_PUBLIC_APP_URL` - Your production app URL

5. **Deploy to Production**
```bash
vercel --prod
```

### Option 2: Custom Server (VPS/Dedicated)

#### Requirements
- Node.js 18+
- nginx (reverse proxy)
- PM2 (process manager)
- SSL certificate

#### Installation Steps

1. **Install dependencies on server**
```bash
ssh user@your-server
cd /var/www/seedup-web
npm install
npm run build
```

2. **Install PM2**
```bash
npm install -g pm2
```

3. **Create PM2 ecosystem file**

Create `ecosystem.config.js`:
```javascript
module.exports = {
  apps: [{
    name: 'seedup-web',
    script: 'npm',
    args: 'start',
    cwd: '/var/www/seedup-web',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 3001,
      NEXT_PUBLIC_API_URL: 'https://api.seedup.tn',
      NEXT_PUBLIC_APP_URL: 'https://www.seedup.tn'
    }
  }]
};
```

4. **Start with PM2**
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

5. **Configure nginx**

Create `/etc/nginx/sites-available/seedup-web`:
```nginx
server {
    listen 80;
    server_name www.seedup.tn seedup.tn;

    # Redirect HTTP to HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name www.seedup.tn seedup.tn;

    # SSL Configuration
    ssl_certificate /etc/letsencrypt/live/seedup.tn/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/seedup.tn/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Security Headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    location / {
        proxy_pass http://localhost:3001;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # Next.js static files
    location /_next/static/ {
        proxy_pass http://localhost:3001;
        proxy_cache_valid 200 60m;
        add_header Cache-Control "public, max-age=31536000, immutable";
    }

    # Public static files
    location /static/ {
        alias /var/www/seedup-web/public/;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

6. **Enable site and restart nginx**
```bash
sudo ln -s /etc/nginx/sites-available/seedup-web /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

7. **Setup SSL with Let's Encrypt**
```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d seedup.tn -d www.seedup.tn
```

### Option 3: Docker

1. **Create Dockerfile**

Create `Dockerfile` in web directory:
```dockerfile
FROM node:18-alpine AS base

# Install dependencies only when needed
FROM base AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app

COPY package*.json ./
RUN npm ci

# Rebuild the source code only when needed
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

ENV NEXT_TELEMETRY_DISABLED 1

RUN npm run build

# Production image, copy all the files and run next
FROM base AS runner
WORKDIR /app

ENV NODE_ENV production
ENV NEXT_TELEMETRY_DISABLED 1

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public

# Set the correct permission for prerender cache
RUN mkdir .next
RUN chown nextjs:nodejs .next

# Automatically leverage output traces to reduce image size
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3001

ENV PORT 3001

CMD ["node", "server.js"]
```

2. **Create .dockerignore**
```
node_modules
.next
.git
.gitignore
README.md
*.md
```

3. **Update next.config.js for standalone output**
```javascript
const nextConfig = {
  output: 'standalone',
  // ... other config
};
```

4. **Build and run Docker image**
```bash
docker build -t seedup-web .
docker run -p 3001:3001 -e NEXT_PUBLIC_API_URL=https://api.seedup.tn seedup-web
```

5. **Docker Compose (optional)**

Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  web:
    build: .
    container_name: seedup-web
    restart: always
    ports:
      - "3001:3001"
    environment:
      - NODE_ENV=production
      - NEXT_PUBLIC_API_URL=https://api.seedup.tn
      - NEXT_PUBLIC_APP_URL=https://www.seedup.tn
    networks:
      - seedup-network

networks:
  seedup-network:
    driver: bridge
```

Run with:
```bash
docker-compose up -d
```

## 🔧 Production Configuration

### Environment Variables

Create `.env.production`:
```env
NODE_ENV=production
NEXT_PUBLIC_API_URL=https://api.seedup.tn
NEXT_PUBLIC_APP_URL=https://www.seedup.tn
NEXT_PUBLIC_APP_NAME=SeedUp
NEXT_PUBLIC_ECO_PERCENTAGE=60
NEXT_PUBLIC_PLATFORM_COMMISSION=5
```

### Performance Optimizations

1. **Enable compression in next.config.js**
```javascript
const nextConfig = {
  compress: true,
  poweredByHeader: false,
  // ... other config
};
```

2. **Configure caching headers**
```javascript
async headers() {
  return [
    {
      source: '/:path*',
      headers: [
        {
          key: 'X-DNS-Prefetch-Control',
          value: 'on'
        },
        {
          key: 'Strict-Transport-Security',
          value: 'max-age=63072000; includeSubDomains; preload'
        }
      ],
    },
  ]
}
```

### Security Hardening

1. **Install security packages**
```bash
npm install helmet csurf express-rate-limit
```

2. **Add security headers**
```javascript
// In next.config.js
const securityHeaders = [
  {
    key: 'X-Frame-Options',
    value: 'SAMEORIGIN'
  },
  {
    key: 'X-Content-Type-Options',
    value: 'nosniff'
  },
  {
    key: 'X-XSS-Protection',
    value: '1; mode=block'
  },
  {
    key: 'Referrer-Policy',
    value: 'strict-origin-when-cross-origin'
  }
];
```

## 📊 Monitoring

### Setup PM2 Monitoring
```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

### Health Check Endpoint

Add health check in `src/app/api/health/route.ts`:
```typescript
export async function GET() {
  return Response.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version
  });
}
```

### Monitoring Tools
- **Sentry** - Error tracking
- **LogRocket** - Session replay
- **Google Analytics** - Usage analytics
- **Vercel Analytics** - Web vitals

## 🔄 CI/CD Pipeline

### GitHub Actions Example

Create `.github/workflows/deploy.yml`:
```yaml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3
      
      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          
      - name: Install dependencies
        run: |
          cd web
          npm ci
          
      - name: Build
        run: |
          cd web
          npm run build
          
      - name: Deploy to Vercel
        uses: amondnet/vercel-action@v20
        with:
          vercel-token: ${{ secrets.VERCEL_TOKEN }}
          vercel-org-id: ${{ secrets.VERCEL_ORG_ID }}
          vercel-project-id: ${{ secrets.VERCEL_PROJECT_ID }}
          working-directory: ./web
```

## 🔍 Troubleshooting

### Build fails
- Check Node.js version (18+)
- Clear `.next` and `node_modules`
- Run `npm run type-check` for TypeScript errors

### Slow performance
- Enable Next.js caching
- Use CDN for static assets
- Enable compression
- Optimize images

### API connection errors
- Verify CORS settings in backend
- Check environment variables
- Ensure SSL certificates are valid
- Test API endpoints

## 📈 Scaling

### Horizontal Scaling
- Use PM2 cluster mode
- Add more server instances
- Use load balancer (nginx/HAProxy)

### Vertical Scaling
- Increase server resources
- Optimize database queries
- Implement caching (Redis)

### CDN Integration
- Cloudflare
- AWS CloudFront
- Vercel Edge Network

## 🎯 Post-Deployment Checklist

✅ Environment variables configured
✅ SSL certificate installed
✅ Database connection tested
✅ API endpoints accessible
✅ Error tracking enabled
✅ Monitoring configured
✅ Backup strategy in place
✅ Security headers configured
✅ Performance optimized
✅ SEO metadata configured
✅ Analytics installed
✅ User testing completed

## 📞 Support

For deployment issues:
- Check logs: `pm2 logs seedup-web`
- Monitor errors: Sentry dashboard
- Server status: `pm2 status`
- nginx errors: `/var/log/nginx/error.log`

---

Happy Deploying! 🚀
