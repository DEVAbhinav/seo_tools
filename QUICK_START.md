# Quick Start Guide - Consolidated SEO Tools

## 🚀 Running the Consolidated Application

### Prerequisites
- MongoDB running on localhost:27017
- Redis running on localhost:6379 (for Content Pipeline queues)
- Node.js 18+

### Step 1: Configure Environment Variables

Create `/api/.env`:
```bash
cd /Users/britz/Desktop/Code/seo_tools/api
cp .env.example .env
# Edit .env with your credentials
```

**Minimum required variables:**
```env
PORT=4000
ALLOWED_ORIGINS=http://localhost:3001
MONGODB_URI=mongodb://localhost:27017/seo-tools
MONGODB_URI_CONTENT_PIPELINE=mongodb://localhost:27017/content-pipeline
REDIS_URL=redis://localhost:6379
```

### Step 2: Start Backend

```bash
cd /Users/britz/Desktop/Code/seo_tools/api
PORT=4000 npm run dev
```

Expected output:
```
✅ SEO Tools MongoDB connected successfully
✅ Content Pipeline MongoDB connected successfully
✅ Content Pipeline job queues initialized
✅ SEO Tools cron jobs initialized
🚀 Consolidated API running on http://localhost:4000
   - SEO Tools APIs: /api/*
   - Content Pipeline APIs: /api/v1/*
   - Socket.io: enabled for real-time updates
```

### Step 3: Start Frontend

```bash
cd /Users/britz/Desktop/Code/seo_tools/content-pipeline/frontend
npm run dev
```

Access at: **http://localhost:3001**

### Step 4: Stop Old Services

Stop any dev servers running on ports 3000 or 4001:
```bash
# Kill processes on port 3000 (old SEO Dashboard frontend)
# Kill processes on port 4001 (old SEO API backend)
```

---

## 🧪 Running Tests

```bash
cd /Users/britz/Desktop/Code/seo_tools/content-pipeline/frontend
npx playwright test
```

---

## 📊 Accessing Tools

All tools available from unified dashboard at http://localhost:3001:

- **Keyword Research** → http://localhost:3001/keyword-research
- **Domains** → http://localhost:3001/domains
- **Rankings** → http://localhost:3001/rankings
- **Content Pipeline** → http://localhost:3001/content
- **Channels** → http://localhost:3001/channels
- **Analytics** → http://localhost:3001/analytics
- **Pipeline Manager** → http://localhost:3001/pipeline

---

## 🔧 Troubleshooting

**Backend fails to start:**
- Check MongoDB is running
- Check Redis is running (for Content Pipeline)
- Verify PORT=4000 in .env

**Frontend shows connection errors:**
- Verify backend is running on port 4000
- Check NEXT_PUBLIC_API_URL in frontend (should be http://localhost:4000)

**OAuth features don't work:**
- Configure Google/Facebook OAuth credentials in .env
- See walkthrough.md for detailed OAuth setup

---

## 📁 Project Structure

```
seo_tools/
├── api/ (PORT 4000)
│   ├── src/
│   │   ├── routes/           # SEO + Content Pipeline routes
│   │   ├── services/         # Business logic
│   │   ├── db/              # Mongoose models
│   │   ├── jobs/            # Queue workers
│   │   └── server.ts        # Unified server
│   └── package.json         # Consolidated dependencies
│
└── content-pipeline/
    └── frontend/ (PORT 3001)
        ├── app/
        │   ├── page.tsx              # Unified dashboard
        │   ├── keyword-research/     # SEO Tools
        │   ├── domains/
        │   ├── rankings/
        │   ├── content/              # Content Pipeline
        │   ├── channels/
        │   └── analytics/
        ├── components/               # Lucid Air theme components
        └── e2e/
            └── consolidated.spec.ts  # E2E tests
```
