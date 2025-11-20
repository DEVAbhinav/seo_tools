# API Testing Guide

Quick reference for testing the SEO Tools API with real MongoDB and Google APIs.

## Prerequisites

1. MongoDB running on `localhost:27017` or configured URI
2. `.env` file configured with all credentials
3. API server running on port 3001

## Quick Test Commands

### 1. Health Check
```bash
curl http://localhost:3001/health
```

**Expected Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-10-24T..."
}
```

---

### 2. Create a Domain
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
      "maxKeywords": 500,
      "excludePatterns": ["kashi taxi", "brand.*"]
    }
  }'
```

**Expected Response:**
```json
{
  "message": "Domain created successfully",
  "domainId": "...",
  "domain": { ... }
}
```

---

### 3. List All Domains
```bash
curl http://localhost:3001/api/domains
```

---

### 4. Trigger GSC Keyword Discovery
```bash
curl -X POST http://localhost:3001/api/domains/kashitaxi.in/discover-keywords
```

**Expected Response:**
```json
{
  "message": "Successfully discovered 47 keywords",
  "domain": "kashitaxi.in",
  "keywordsAdded": 47
}
```

**What it does:**
- Connects to Google Search Console
- Fetches last 28 days of search analytics
- Filters by your discovery rules
- Adds qualifying keywords to MongoDB
- Tags them with source: "gsc"

---

### 5. Get Keywords for Domain
```bash
curl http://localhost:3001/api/domains/kashitaxi.in/keywords
```

**Expected Response:**
```json
{
  "domain": "kashitaxi.in",
  "totalKeywords": 47,
  "keywords": [
    {
      "keyword": "taxi varanasi",
      "priority": "high",
      "source": "gsc",
      "sourceMetadata": {
        "impressions": 1200,
        "clicks": 45,
        "avgPosition": 3.2,
        "ctr": 0.0375
      },
      "isTracked": true,
      ...
    }
  ]
}
```

---

### 6. Keyword Research (Real-time)
```bash
curl -X POST http://localhost:3001/api/keyword-research \
  -H "Content-Type: application/json" \
  -d '{
    "seedKeyword": "taxi booking varanasi",
    "geoTargetConstant": "geoTargetConstants/2356",
    "languageConstant": "languageConstants/1000",
    "maxResults": 10,
    "includeSerpAnalysis": true
  }'
```

**Expected Response:**
```json
{
  "keywords": [
    {
      "keyword": "taxi booking varanasi",
      "googleMetrics": {
        "avgMonthlySearches": 1200,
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

**What it does:**
1. Checks MongoDB for cached data
2. If found and <7 days old → returns from cache (instant)
3. If not found or >7 days old:
   - Calls Google Ads Keyword Planner API
   - Runs Puppeteer SERP analysis (if requested)
   - Saves to MongoDB
   - Returns fresh data

---

### 7. Check Current Rankings
```bash
curl http://localhost:3001/api/rankings/kashitaxi.in
```

**Expected Response:**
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

---

### 8. Get Ranking History
```bash
curl "http://localhost:3001/api/rankings/kashitaxi.in/history/taxi%20varanasi?days=30"
```

**Expected Response:**
```json
{
  "domain": "kashitaxi.in",
  "keyword": "taxi varanasi",
  "days": 30,
  "history": [
    {
      "date": "2025-10-24",
      "position": 4,
      "positionChange": 2,
      "previousPosition": 6
    },
    {
      "date": "2025-10-23",
      "position": 6,
      "positionChange": -1,
      "previousPosition": 5
    }
  ]
}
```

---

### 9. Manual Rank Check (Single Keyword)
```bash
curl -X POST http://localhost:3001/api/rankings/kashitaxi.in/check \
  -H "Content-Type: application/json" \
  -d '{"keyword": "taxi varanasi"}'
```

**What it does:**
- Launches Puppeteer
- Searches Google for the keyword
- Extracts organic results
- Finds your domain's position
- Returns position (or null if not ranked)

**⚠️ Slow:** Takes 5-10 seconds per keyword (Puppeteer overhead)

---

### 10. Manual Rank Check (All Keywords)
```bash
curl -X POST http://localhost:3001/api/rankings/kashitaxi.in/check \
  -H "Content-Type: application/json" \
  -d '{}'
```

**What it does:**
- Gets all tracked keywords for domain
- Checks each keyword's rank with Puppeteer
- Saves to MongoDB with position changes
- Returns count of keywords tracked

**⚠️ Very Slow:** Takes 3-5 seconds per keyword (with rate limiting)

---

## Testing Cron Jobs

Cron jobs run automatically, but you can test them manually:

### Check Cron Job Logs (if implemented)
```bash
curl http://localhost:3001/api/cron-logs?limit=10
```

### Monitor Server Logs
```bash
pm2 logs seo-api --lines 100
```

**Look for:**
```
[gsc-keyword-discovery] Starting job at 2025-10-24T01:00:00Z
[gsc-keyword-discovery] Found 2 domains with auto-discovery enabled
[gsc-keyword-discovery] Discovered 47 keywords for: kashitaxi.in
[gsc-keyword-discovery] Completed in 12340ms. Discovered: 47, Failed: 0

[keyword-refresh] Starting job at 2025-10-24T02:00:00Z
[keyword-refresh] Found 47 tracked keywords
[keyword-refresh] Refreshed: taxi varanasi
[keyword-refresh] Completed in 45678ms. Processed: 47, Failed: 0

[rank-tracking] Starting job at 2025-10-24T03:00:00Z
[rank-tracking] Found 1 active domains
[rank-tracking] Tracking ranks for kashitaxi.in
[rank-tracking] "taxi varanasi" → #4 (+2 positions)
[rank-tracking] Completed in 234567ms. Tracked: 47, Failed: 0
```

---

## Testing Workflow: Day 1

### Morning (Setup)
```bash
# 1. Create domain
curl -X POST http://localhost:3001/api/domains -d '{...}'

# 2. Trigger keyword discovery
curl -X POST http://localhost:3001/api/domains/kashitaxi.in/discover-keywords

# 3. Verify keywords were discovered
curl http://localhost:3001/api/domains/kashitaxi.in/keywords
```

### Evening (Check Initial Rankings)
```bash
# Trigger manual rank check for all keywords
curl -X POST http://localhost:3001/api/rankings/kashitaxi.in/check -d '{}'

# View results
curl http://localhost:3001/api/rankings/kashitaxi.in
```

---

## Testing Workflow: Day 2+

### Check Automated Results
```bash
# Morning: Check if cron jobs ran successfully
pm2 logs seo-api --lines 200 | grep "Completed in"

# View updated rankings
curl http://localhost:3001/api/rankings/kashitaxi.in

# View 7-day trend for specific keyword
curl "http://localhost:3001/api/rankings/kashitaxi.in/history/taxi%20varanasi?days=7"
```

---

## Common Issues & Solutions

### "MongoDB connection failed"
```bash
# Check if MongoDB is running
sudo systemctl status mongod

# Test connection
mongosh mongodb://localhost:27017/seo_tools
```

### "Google Ads API error: 401"
- Check if `GOOGLE_ADS_REFRESH_TOKEN` is valid
- Regenerate refresh token if expired
- Verify `GOOGLE_ADS_DEVELOPER_TOKEN` is correct

### "GSC discovery found 0 keywords"
- Check if `gscPropertyUrl` format is correct: `sc-domain:example.com`
- Verify GSC refresh token has permission for the property
- Check if site has search traffic in GSC (requires data)
- Lower `minImpressions` in discovery rules

### "Rank tracking failed"
- Check if Chrome/Chromium is installed
- Verify `PUPPETEER_EXECUTABLE_PATH` if using system Chrome
- Increase rate limiting delay (3-5 seconds is safe)
- Check Google isn't blocking your IP (use residential proxy if needed)

---

## Performance Benchmarks

### Keyword Research (with SERP analysis)
- **Cache Hit:** <50ms (MongoDB lookup)
- **Cache Miss:** 15-30 seconds (Google Ads API + Puppeteer SERP analysis)

### GSC Keyword Discovery
- **50 keywords:** ~10-15 seconds (GSC API + filtering + MongoDB inserts)

### Rank Tracking
- **Single keyword:** 5-10 seconds (Puppeteer SERP scraping)
- **100 keywords:** 8-15 minutes (with 3-5 sec rate limiting)

---

## Next Steps

After testing all endpoints:

1. **Monitor for 7 days** - Verify cron jobs run successfully each day
2. **Adjust discovery rules** - Fine-tune based on results
3. **Build frontend dashboards** - Visualize the data
4. **Set up alerts** - Email on big rank changes
5. **Scale as needed** - Add more domains, keywords, or tracking frequency
