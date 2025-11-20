# SEO Tools API

Backend Node.js/Express API that powers the SEO Dashboard. This API provides endpoints for keyword research, rank tracking, backlink monitoring, and other SEO analytics features.

## Architecture

This API is designed to run independently from the frontend, enabling:
- Horizontal scaling of compute-heavy operations (Puppeteer scraping, SERP analysis)
- Deployment on a dedicated VM with sufficient resources
- Multiple frontend clients (web, mobile, internal tools)
- Background cron jobs for scheduled tasks (rank tracking, backlink monitoring)
- MongoDB for data persistence and caching

## Features

### 1. Keyword Research (`/api/keyword-research`)
- Fetch keyword ideas from Google Ads Keyword Planner API (FREE tier)
- Calculate real-time keyword difficulty scores using Puppeteer + SERP analysis
- Analyze domain authority, backlinks, content depth, and SERP features
- 1-week data caching strategy (check MongoDB first, only call API if stale)

### 2. Domain Management (`/api/domains`)
- Configure multiple domains for tracking
- Integrate with Google Search Console for automatic keyword discovery
- Set custom discovery rules (min impressions, position thresholds, exclusion patterns)
- Enable/disable tracking per domain

### 3. Rank Tracking (`/api/rankings`)
- Automated daily rank tracking using Puppeteer
- Track position changes over time
- Historical ranking data with 30-day+ trends
- Manual rank checks for immediate insights

### 4. Google Search Console Integration
- Automatic keyword discovery from GSC search analytics
- Discovers keywords your site actually ranks for (based on impressions + position)
- Filters by configurable rules (e.g., min 100 impressions, top 20 position)
- Calculates priority (high/medium/low) based on traffic potential

### 5. Automated Cron Jobs
- **1:00 AM** - GSC keyword discovery (finds new keywords to track)
- **2:00 AM** - Keyword data refresh (updates Google Ads metrics)
- **3:00 AM** - Rank tracking (checks positions for all domains)
- **4:00 AM Monday** - Backlink monitoring (planned)

## Prerequisites

1. **Node.js 18+** and **npm**
2. **MongoDB 6+** - Local or hosted instance
3. **Google Ads API credentials**:
   - OAuth2 client ID and secret
   - Refresh token for a Google Ads account
   - Developer token (test mode works for development)
   - Customer ID
4. **Google Search Console API credentials**:
   - OAuth2 client ID and secret
   - Refresh token with GSC access
5. **Chromium/Chrome** installed on your system (recommended for production):
   - Set `PUPPETEER_EXECUTABLE_PATH` to avoid bundling Chromium
6. **(Optional)** Open PageRank API key for enhanced domain authority metrics

## Getting Started

```bash
cd api
cp .env.example .env
# Edit .env and fill in your Google Ads credentials

npm install
npm run dev
```

The API will start on `http://localhost:3001` (or the port specified in `.env`).

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `PORT` | ➖ | Server port (default: 3001) |
| `NODE_ENV` | ➖ | Environment (`development` or `production`) |
| `ALLOWED_ORIGINS` | ✅ | Comma-separated CORS origins (e.g., `http://localhost:3000,https://your-app.azurestaticapps.net`) |
| **MongoDB** |||
| `MONGODB_URI` | ✅ | MongoDB connection string (e.g., `mongodb://localhost:27017/seo_tools`) |
| **Google Ads API** |||
| `GOOGLE_ADS_CLIENT_ID` | ✅ | OAuth2 client ID |
| `GOOGLE_ADS_CLIENT_SECRET` | ✅ | OAuth2 client secret |
| `GOOGLE_ADS_REFRESH_TOKEN` | ✅ | Refresh token |
| `GOOGLE_ADS_DEVELOPER_TOKEN` | ✅ | Developer token |
| `GOOGLE_ADS_CUSTOMER_ID` | ✅ | Customer ID (format: `1234567890`) |
| `GOOGLE_ADS_LOGIN_CUSTOMER_ID` | ➖ | Manager account ID (only if using MCC) |
| **Google Search Console API** |||
| `GSC_CLIENT_ID` | ✅ | OAuth2 client ID (can be same as Google Ads) |
| `GSC_CLIENT_SECRET` | ✅ | OAuth2 client secret |
| `GSC_REFRESH_TOKEN` | ✅ | Refresh token with GSC permissions |
| **SERP Analysis** |||
| `PUPPETEER_EXECUTABLE_PATH` | ➖ | Path to Chrome/Chromium binary |
| `KEYWORD_DIFFICULTY_MAX_RESULTS` | ➖ | Max keywords to analyze per request (default: 6) |
| `SERP_FETCH_TIMEOUT_MS` | ➖ | Puppeteer navigation timeout (default: 45000) |
| **Optional** |||
| `OPENPAGERANK_API_KEY` | ➖ | Open PageRank API key for domain authority hints |

## Project Structure

```
api/
├── src/
│   ├── server.ts                      # Express app entry point
│   ├── config/
│   │   └── database.ts                # MongoDB connection management
│   ├── models/
│   │   ├── schemas.ts                 # MongoDB document schemas
│   │   └── repository.ts              # Database repository with type-safe collections
│   ├── routes/                        # API route handlers
│   │   ├── keyword-research.ts        # Keyword research endpoints
│   │   ├── domains.ts                 # Domain management
│   │   └── rankings.ts                # Rank tracking endpoints
│   ├── services/                      # Business logic & external integrations
│   │   ├── google-ads.service.ts      # Google Ads Keyword Planner integration
│   │   ├── keyword-difficulty.service.ts  # Puppeteer SERP analysis
│   │   ├── keyword.service.ts         # Keyword caching/refresh logic
│   │   ├── gsc.service.ts            # Google Search Console integration
│   │   └── rank-tracking.service.ts   # Rank tracking with Puppeteer
│   └── cron/
│       └── jobs.ts                    # Scheduled cron jobs
├── package.json
├── tsconfig.json
└── .env
```

## Development

```bash
npm run dev       # Start with hot-reload (tsx watch)
npm run build     # Compile TypeScript to dist/
npm start         # Run compiled JavaScript
npm run lint      # Check code quality
```

## API Endpoints

### Keyword Research

#### `POST /api/keyword-research`
Research keywords with Google Ads metrics and difficulty scores.

**Request:**
```json
{
  "seedKeyword": "taxi booking delhi",
  "geoTargetConstant": "geoTargetConstants/1023191",
  "languageConstant": "languageConstants/1000",
  "maxResults": 10,
  "includeSerpAnalysis": true
}
```

**Response:**
```json
{
  "keywords": [
    {
      "keyword": "taxi booking delhi",
      "googleMetrics": {
        "avgMonthlySearches": 12000,
        "competition": "MEDIUM",
        "competitionIndex": 45
      },
      "difficulty": {
        "score": 65,
        "serpFeatures": ["ads", "local_pack"],
        "breakdown": {
          "domainAuthority": 70,
          "backlinks": 75,
          "content": 60,
          "serp": 55
        }
      }
    }
  ]
}
```

### Domain Management

#### `GET /api/domains`
List all configured domains.

#### `POST /api/domains`
Add a new domain for tracking.

**Request:**
```json
{
  "domain": "kashitaxi.in",
  "displayName": "Kashi Taxi",
  "gscPropertyUrl": "sc-domain:kashitaxi.in",
  "autoDiscoverKeywords": true,
  "discoveryRules": {
    "minImpressions": 100,
    "minPosition": 20,
    "maxKeywords": 500,
    "excludePatterns": ["brand.*", "kashi taxi"]
  }
}
```

#### `POST /api/domains/:domain/discover-keywords`
Manually trigger GSC keyword discovery for a domain.

**Response:**
```json
{
  "message": "Successfully discovered 47 keywords",
  "domain": "kashitaxi.in",
  "keywordsAdded": 47
}
```

#### `GET /api/domains/:domain/keywords`
Get all tracked keywords for a domain.

#### `PATCH /api/domains/:domain`
Update domain configuration.

### Rank Tracking

#### `GET /api/rankings/:domain`
Get current rankings and stats for a domain.

**Response:**
```json
{
  "domain": "kashitaxi.in",
  "stats": {
    "totalTracked": 47,
    "ranked": 42,
    "notRanked": 5,
    "top3": 5,
    "top10": 18,
    "top20": 28,
    "averagePosition": 12.4,
    "improved": 12,
    "declined": 8
  },
  "rankings": [...]
}
```

#### `GET /api/rankings/:domain/history/:keyword?days=30`
Get 30-day ranking history for a keyword.

#### `POST /api/rankings/:domain/check`
Manually trigger rank check.

**Request (single keyword):**
```json
{
  "keyword": "taxi delhi airport"
}
```

**Request (all keywords):**
```json
{}
```

## Deployment

### VM Deployment (Recommended)

1. **Install dependencies on your VM**:
   ```bash
   sudo apt-get update
   sudo apt-get install -y chromium-browser
   ```

2. **Set environment variables**:
   ```bash
   export PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium-browser
   export NODE_ENV=production
   export PORT=3001
   # ... add all other required env vars
   ```

3. **Build and run**:
   ```bash
   npm ci --only=production
   npm run build
   npm start
   ```

4. **Use a process manager (PM2)**:
   ```bash
   npm install -g pm2
   pm2 start dist/server.js --name seo-api
   pm2 save
   pm2 startup
   ```

5. **Set up reverse proxy (Nginx)** to handle SSL and forward requests to port 3001.

### Docker Deployment

See `Dockerfile` (to be added) for containerized deployment.

## Testing the API

### 1. Keyword Research
```bash
curl -X POST http://localhost:3001/api/keyword-research \
  -H "Content-Type: application/json" \
  -d '{
    "seedKeyword": "taxi booking delhi",
    "geoTargetConstant": "geoTargetConstants/1023191",
    "languageConstant": "languageConstants/1000",
    "maxResults": 5,
    "includeSerpAnalysis": true
  }'
```

### 2. Add a Domain
```bash
curl -X POST http://localhost:3001/api/domains \
  -H "Content-Type: application/json" \
  -d '{
    "domain": "kashitaxi.in",
    "displayName": "Kashi Taxi",
    "gscPropertyUrl": "sc-domain:kashitaxi.in",
    "autoDiscoverKeywords": true,
    "discoveryRules": {
      "minImpressions": 100,
      "minPosition": 20,
      "maxKeywords": 500
    }
  }'
```

### 3. Trigger Keyword Discovery
```bash
curl -X POST http://localhost:3001/api/domains/kashitaxi.in/discover-keywords
```

### 4. Check Rankings
```bash
curl http://localhost:3001/api/rankings/kashitaxi.in
```

## Security Considerations

- **API Keys**: Never commit `.env` to version control
- **CORS**: Restrict `ALLOWED_ORIGINS` to your production frontend domain
- **Rate Limiting**: Add rate limiting middleware (e.g., `express-rate-limit`) before production
- **Authentication**: Add API key or JWT-based auth for public deployments
- **Firewall**: Restrict VM ports; only expose 80/443 via reverse proxy

## Performance Tips

- Set `PUPPETEER_EXECUTABLE_PATH` to avoid re-downloading Chromium on each build
- Limit `KEYWORD_DIFFICULTY_MAX_RESULTS` to avoid timeouts (recommended: 5-10)
- Use a caching layer (Redis) for frequently requested keyword metrics
- Run on a VM with at least 2GB RAM and 2 CPU cores for Puppeteer stability

## Troubleshooting

**Error: "Cannot find module 'express'"**  
Run `npm install` to install dependencies.

**Error: "Google Ads API error: 401 Unauthorized"**  
Check that your OAuth refresh token is valid and hasn't expired.

**Puppeteer fails to launch Chrome**  
- Ensure Chrome/Chromium is installed on your system
- Set `PUPPETEER_EXECUTABLE_PATH` to the correct binary path
- On Linux, install required dependencies: `sudo apt-get install -y libx11-xcb1 libxcomposite1 libxdamage1 libxrandr2 libgbm1 libnss3 libatk-bridge2.0-0 libgtk-3-0`

**SERP analysis timeouts**  
Increase `SERP_FETCH_TIMEOUT_MS` or reduce `KEYWORD_DIFFICULTY_MAX_RESULTS`.

## License

ISC
