# SEO Tools - Complete Workflow Guide

## System Overview

This guide explains how the complete SEO tracking system works, from initial setup to daily automated operations.

## How It Works: The Complete Flow

### Initial Setup (One-Time)

1. **Install MongoDB** on your VM
2. **Deploy API** to your VM with all environment variables configured
3. **Configure Google APIs**:
   - Google Ads API (for keyword research)
   - Google Search Console API (for keyword discovery and backlinks)
4. **Add Your Domain** via API:
   ```bash
   curl -X POST http://your-api.com/api/domains \
     -H "Content-Type: application/json" \
     -d '{
       "domain": "kashitaxi.in",
       "displayName": "Kashi Taxi",
       "gscPropertyUrl": "sc-domain:kashitaxi.in",
       "autoDiscoverKeywords": true,
       "discoveryRules": {
         "minImpressions": 100,
         "minPosition": 20,
         "maxKeywords": 500,
         "excludePatterns": ["brand.*"]
       }
     }'
   ```

### Automated Daily Workflow

Once configured, the system runs fully automated:

#### 1:00 AM - Keyword Discovery (GSC)
**What happens:**
- System connects to Google Search Console for your domain
- Fetches last 28 days of search performance data
- Filters queries based on your rules:
  - ✅ Min 100 impressions
  - ✅ Ranking in top 20
  - ❌ Excludes brand terms (regex patterns)
- Calculates priority for each keyword:
  - **HIGH**: >1000 impressions + top 5 position
  - **MEDIUM**: >100 impressions + top 20 position
  - **LOW**: Everything else that passes filters
- Automatically adds discovered keywords to MongoDB
- Tags each keyword with source: "gsc" and includes GSC metrics

**Example Output:**
```
[GSC Discovery] Found 47 new keywords for kashitaxi.in
[GSC Discovery] HIGH priority: "taxi booking varanasi" (1200 imp, pos 3.2)
[GSC Discovery] MEDIUM priority: "best taxi service varanasi" (450 imp, pos 8.5)
```

#### 2:00 AM - Keyword Data Refresh
**What happens:**
- Gets all tracked keywords from MongoDB
- For each keyword older than 1 week:
  - Calls Google Ads Keyword Planner API
  - Updates search volume, competition, CPC data
  - Optionally recalculates difficulty score (configurable)
- Skips keywords updated within last 7 days (cache hit)
- Updates `lastUpdated` timestamp

**Why 1 week caching?**
- Search volume doesn't change daily
- Reduces API costs ($0)
- Prevents rate limiting

#### 3:00 AM - Rank Tracking
**What happens:**
- Gets all active domains from MongoDB
- For each domain, gets all tracked keywords
- Uses Puppeteer to check Google SERP positions:
  - Searches Google for each keyword
  - Extracts organic results (skips ads)
  - Finds your domain's position (1-100)
  - Saves position + position change
- Compares with yesterday's position:
  - Positive change = rank improved (e.g., 12 → 8 = +4)
  - Negative change = rank declined (e.g., 8 → 12 = -4)
- Stores daily ranking history in MongoDB
- Rate limits: 3-5 seconds between searches (avoid detection)

**Example Output:**
```
[Rank Tracking] kashitaxi.in
[Rank Tracking] "taxi varanasi" → #4 (+2 positions)
[Rank Tracking] "book taxi online" → #15 (-3 positions)
[Rank Tracking] "varanasi airport taxi" → Not ranked (was #23)
```

#### 4:00 AM Monday - Backlink Monitoring
**What happens:**
- Connects to Google Search Console
- Fetches backlink data
- Compares with previous week's snapshot
- Detects:
  - New backlinks acquired
  - Lost backlinks (404, removed, nofollow added)
  - Changes in anchor text
- Stores in MongoDB with status: "active" or "lost"

*(Implementation in progress)*

### Manual Operations

#### Check Keyword Research (Anytime)
**Via Frontend:**
1. Open `https://your-app.azurestaticapps.net`
2. Enter seed keyword
3. Click "Search"
4. Results show:
   - Google Ads metrics (search volume, competition, CPC)
   - Difficulty score (0-100)
   - SERP features (ads, featured snippet, PAA, local pack)

**Via API:**
```bash
curl -X POST http://your-api.com/api/keyword-research \
  -H "Content-Type: application/json" \
  -d '{
    "seedKeyword": "taxi varanasi",
    "geoTargetConstant": "geoTargetConstants/1023191",
    "languageConstant": "languageConstants/1000",
    "maxResults": 10,
    "includeSerpAnalysis": true
  }'
```

#### Manually Trigger Keyword Discovery
```bash
curl -X POST http://your-api.com/api/domains/kashitaxi.in/discover-keywords
```

#### Check Current Rankings
```bash
curl http://your-api.com/api/rankings/kashitaxi.in
```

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

#### Get Ranking History for a Keyword
```bash
curl "http://your-api.com/api/rankings/kashitaxi.in/history/taxi%20varanasi?days=30"
```

## Data Storage: MongoDB Collections

### 1. `keywords` Collection
Stores all keywords with Google Ads metrics + difficulty scores.

**Key Fields:**
- `keyword`: The search term
- `googleMetrics`: Search volume, competition, CPC
- `difficulty.score`: 0-100 (lower = easier to rank)
- `isTracked`: Boolean (should we track ranks for this?)
- `priority`: "high" | "medium" | "low"
- `source`: "manual" | "gsc" | "competitor" | "suggestion"
- `sourceMetadata`: GSC impressions, clicks, CTR, position

### 2. `rankings` Collection
Daily ranking snapshots for each domain+keyword.

**Key Fields:**
- `domain`: Which site we're tracking
- `keyword`: What we're tracking
- `position`: Current SERP position (1-100, null if not ranked)
- `positionChange`: Difference from previous day
- `date`: Date of this check (truncated to day)
- `device`: "desktop" | "mobile"

### 3. `domains` Collection
Configuration for each tracked domain.

**Key Fields:**
- `domain`: e.g., "kashitaxi.in"
- `gscPropertyUrl`: GSC property identifier
- `autoDiscoverKeywords`: Enable/disable auto-discovery
- `discoveryRules`: Filters for GSC keyword discovery
- `isActive`: Should we track this domain?

### 4. `gsc_performance` Collection
Raw Google Search Console performance data.

### 5. `backlinks` Collection
Backlink tracking from GSC.

### 6. `cron_job_logs` Collection
Execution logs for all cron jobs (success/failure, duration, records processed).

## Key Design Decisions

### Why Check DB First, Then API?
**Problem:** Google Ads API has rate limits and costs.

**Solution:** 1-week caching strategy
- When user requests keyword data, check MongoDB first
- If found and < 7 days old → return from DB (instant, $0)
- If not found or > 7 days old → call API + save to DB

**Result:** 99% cache hit rate for frequently checked keywords

### Why Auto-Discovery via GSC?
**Problem:** How do you know which keywords to track?

**Traditional approach:** Manually add keywords (tedious, incomplete)

**Our approach:** Let GSC tell us!
- GSC knows every query that triggered your site in search results
- Filter by relevance (impressions, position)
- Automatically track keywords you're already ranking for
- Discover long-tail keywords you didn't know existed

**Example Discovery:**
```
Manual list: ["taxi varanasi", "book taxi"]
GSC discovers: [
  "taxi service varanasi to gorakhpur",
  "varanasi airport to city taxi fare",
  "kashi vishwanath temple to airport taxi",
  ...47 more long-tail keywords
]
```

### Why Daily Rank Tracking at 3 AM?
- **Google SERPs are most stable 1-5 AM** (less personalization noise)
- **After keyword refresh** (2 AM) ensures we have latest data
- **Before business hours** so fresh data is ready by morning
- **Rate limiting** (3-5 sec between checks) takes time for many keywords

### Why Puppeteer Instead of Rank Tracking API?
**Paid rank tracking APIs:**
- DataForSEO: $0.001-0.003 per keyword/day (500 keywords = $15-45/month)
- SEMrush API: $40-400/month
- AccuRanker API: $100+/month

**Our approach:**
- Puppeteer + Chromium = FREE
- Self-hosted on VM = control over rate limits
- 3-5 sec delays = appears as normal user behavior
- Downside: Slower (but runs at 3 AM, so no impact)

## Monitoring & Logs

### Check Cron Job Execution
```bash
curl http://your-api.com/api/cron-logs?job=rank-tracking&limit=10
```

### View Logs on Server
```bash
pm2 logs seo-api --lines 100
```

## Scaling Considerations

### Current Setup (Single VM)
- Works for: 1-3 domains, up to 500 keywords
- Daily rank checks: ~30-45 minutes

### If You Need to Scale
1. **Separate rank tracking to dedicated worker**:
   - Main API VM
   - Rank tracking worker VM (multiple instances)
   - Distribute keywords across workers

2. **Use Redis for job queue**:
   - Add keywords to queue
   - Workers pull from queue
   - Prevents duplicate checks

3. **Switch to hybrid approach**:
   - Use Puppeteer for critical keywords
   - Use paid API for bulk keywords

## Troubleshooting

### "No keywords discovered from GSC"
**Check:**
- Is `gscPropertyUrl` correct? (should be `sc-domain:your-domain.com`)
- Is GSC refresh token valid?
- Does your site have search traffic in GSC?
- Are discovery rules too strict? (lower `minImpressions`)

### "Rank tracking failed"
**Check:**
- Is Chromium installed? (`PUPPETEER_EXECUTABLE_PATH`)
- Is VM timing out? (increase `SERP_FETCH_TIMEOUT_MS`)
- Are you being rate limited by Google? (increase delay between checks)

### "MongoDB connection failed"
**Check:**
- Is MongoDB running? (`sudo systemctl status mongod`)
- Is `MONGODB_URI` correct?
- Can the API connect to MongoDB? (check firewall rules)

## Next Steps

1. **Monitor first week of automated tracking**
   - Check cron logs daily
   - Verify keyword discovery is working
   - Review ranking data quality

2. **Adjust discovery rules** based on results
   - If too many keywords: increase `minImpressions`
   - If too few keywords: decrease `minPosition` (track top 50 instead of top 20)

3. **Build frontend dashboards**
   - GSC performance dashboard
   - Ranking trends chart (30-day line graph)
   - Keyword opportunity matrix (high impressions + low position = opportunities)

4. **Add email alerts** (optional)
   - Daily summary email
   - Alert on big rank changes (+10 or -10 positions)
   - New keyword discoveries
