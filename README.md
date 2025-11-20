# SEO Tools Project

Custom SEO dashboard for `kashitaxi.in` - a $0/month solution replacing expensive tools like Ahrefs/SEMrush.

## Project Structure

This monorepo contains three main components:

```
seo_tools/
├── docs.md                    # Product Requirements Document (PRD)
├── api/                       # Node.js/Express backend API
│   ├── src/
│   │   ├── server.ts
│   │   ├── routes/           # API endpoints (keyword research, rank tracking, etc.)
│   │   ├── services/         # Business logic (Google Ads, SERP scraping, etc.)
│   │   └── types/
│   └── README.md
├── frontend/                  # Next.js static web app (Azure Static Web Apps)
│   ├── app/
│   │   ├── page.tsx          # Keyword research tool
│   │   ├── components/
│   │   └── types/
│   └── README.md
└── keyword-planner/          # [DEPRECATED] Original monolithic Next.js app
    └── ...
```

## Architecture

### Backend API (`/api`)
- **Technology**: Node.js + Express + TypeScript + MongoDB
- **Deployment**: Dedicated VM (for Puppeteer + long-running jobs)
- **Features**:
  - Real-time keyword research via Google Ads API (FREE)
  - SERP difficulty analysis with Puppeteer (FREE)
  - Google Search Console integration for keyword discovery (FREE)
  - Automated rank tracking with daily cron jobs
  - 1-week data caching to minimize API calls
  - Background cron jobs: GSC discovery → keyword refresh → rank tracking → backlinks
  - Extensible for future SEO features

### Frontend (`/frontend`)
- **Technology**: Next.js 14 (static export) + React 18 + TypeScript
- **Deployment**: Azure Static Web Apps
- **Features**:
  - Interactive dashboard for keyword research
  - Client-side state management
  - Calls backend API for all data (no direct API calls from frontend)
  - Future pages: GSC dashboard, rank tracker, backlink monitor, site health

### Database (`MongoDB`)
- **Deployment**: Self-hosted on VM (MongoDB 6+)
- **Collections**: keywords, rankings, domains, gsc_performance, backlinks, cron_logs
- **Strategy**: Cache-first (check DB → only fetch API if data >1 week old)

## Quick Start

### 1. Backend API

```bash
cd api
cp .env.example .env
# Edit .env with your Google Ads credentials
npm install
npm run dev
```

API runs on `http://localhost:3001`

### 2. Frontend

```bash
cd frontend
cp .env.local.example .env.local
# Set NEXT_PUBLIC_API_URL=http://localhost:3001
npm install
npm run dev
```

Frontend runs on `http://localhost:3000`

## Deployment Guide

### Backend (VM Deployment)

1. **Provision a VM** (2GB RAM, 2 CPU cores minimum)
2. **Install Chromium**: `sudo apt-get install chromium-browser`
3. **Set environment variables** in `.env`
4. **Build and run**:
   ```bash
   npm ci --only=production
   npm run build
   pm2 start dist/server.js --name seo-api
   ```
5. **Configure Nginx** reverse proxy for SSL termination

See `/api/README.md` for detailed instructions.

### Frontend (Azure Static Web Apps)

1. **Create Azure Static Web App** in Azure Portal
2. **Connect GitHub repo**
3. **Set build config**:
   - App location: `/frontend`
   - Output location: `out`
4. **Add environment variables** in Azure Portal:
   - `NEXT_PUBLIC_API_URL` = Your backend API URL
5. **Push to GitHub** to trigger auto-deployment

See `/frontend/README.md` for detailed instructions.

## Features Implemented

✅ **Keyword Research Tool** (F3 from PRD)
- Real-time Google Keyword Planner integration (FREE API)
- Custom keyword difficulty (KD) scoring with Puppeteer
- SERP feature analysis (featured snippets, PAA, local pack)
- Domain authority + backlink heuristics
- Search volume and competition metrics
- 1-week caching to reduce API costs

✅ **Domain Management System**
- Multi-domain tracking support
- Google Search Console integration
- Automatic keyword discovery from GSC
- Configurable discovery rules (min impressions, position, exclusions)

✅ **Rank Tracking**
- Automated daily rank tracking via Puppeteer
- Historical ranking data storage
- Position change tracking (improved/declined)
- Manual rank checks via API
- Stats dashboard (top 3/10/20, average position)

✅ **Automated Cron Jobs**
- 1:00 AM: GSC keyword discovery (finds new keywords to track)
- 2:00 AM: Keyword data refresh (updates Google Ads metrics)
- 3:00 AM: Rank tracking (checks positions for all domains)
- 4:00 AM Monday: Backlink monitoring (structure ready)

## Features Planned

🔄 **GSC Dashboard** (F1)
- Performance trends
- Top keywords and opportunity analysis
- Content decay detection

🔄 **Backlink Monitor** (F4)
- GSC backlink data integration (API setup complete)
- New/lost backlink tracking
- Anchor text distribution

🔄 **On-Page SEO Analyzer** (F5)
- Crawl and analyze individual URLs
- SEO score with actionable recommendations

🔄 **Site Health Dashboard** (F6)
- Lighthouse integration
- Core Web Vitals monitoring
- Indexation status from GSC

## Tech Stack

- **Frontend**: React 18 + Next.js 14 + TypeScript
- **Backend**: Node.js + Express + TypeScript
- **Database**: MongoDB (local hosted)
- **Data Sources**:
  - Google Search Console API (FREE)
  - Google Ads API / Keyword Planner (FREE)
  - Puppeteer for SERP scraping (FREE)
  - Lighthouse API (FREE)
- **Deployment**:
  - Frontend: Azure Static Web Apps
  - Backend: VM (Ubuntu/Debian)

## Core Principles

1. **$0/month operational cost**: All features use free APIs and self-hosted scraping
2. **Data ownership**: All data stored in our own MongoDB instance
3. **Real-time analysis**: Keyword research runs on-demand, not via cron
4. **Scalable architecture**: Backend API can be horizontally scaled

## Development Roadmap

### Phase 1: Keyword Research ✅ COMPLETE
- Google Keyword Planner integration
- Real-time KD scoring with Puppeteer
- Interactive frontend with sortable results table
- MongoDB caching with 1-week staleness check

### Phase 2: Core Tracking Features ✅ COMPLETE
- GSC integration for keyword discovery
- Rank tracker with Puppeteer + automated cron jobs
- Domain management system
- Historical ranking data

### Phase 3: Backlink Monitoring (IN PROGRESS)
- GSC backlink API integration
- New/lost backlink tracking
- Anchor text analysis

### Phase 4: Advanced Features
- GSC dashboard frontend
- Rank tracking dashboard with charts
- On-page SEO analyzer
- Site health dashboard
- Automated email reports

## Environment Setup

### Google Ads API Setup

1. Create a Google Ads account
2. Enable Google Ads API in Google Cloud Console
3. Create OAuth2 credentials
4. Generate a refresh token
5. Request a developer token (test mode works)
6. Add all credentials to `/api/.env`

### Azure Static Web Apps Setup

1. Sign up for Azure account (free tier available)
2. Create Static Web App resource
3. Connect to GitHub
4. Configure build settings
5. Add environment variables

## Contributing

1. Clone the repo
2. Create a feature branch
3. Make changes in either `/api` or `/frontend`
4. Test locally
5. Submit a pull request

## License

ISC

## Support

For questions or issues, refer to:
- `/api/README.md` for backend setup
- `/frontend/README.md` for frontend setup
- `docs.md` for product requirements and feature specs
