# Page-Level Tracking Architecture for Large Websites

## Problem Statement

**Question:** How do we track 100+ pages on a website?

**Challenge:** Current system tracks keywords globally per domain. For a site with 100 pages:
- Each page targets 5-10 keywords = **500-1000 keywords total**
- Daily rank checks × 1000 keywords = **API rate limit issues**
- Storage: 1000 keywords × 365 days = **365,000 ranking records/year**
- No page-to-keyword relationship = **can't see which pages rank**

---

## Proposed Solution: Page-Centric Architecture

### 1. New Schema: Pages Collection

```typescript
// api/src/models/Page.ts
interface Page {
  _id: ObjectId;
  domain: string;                    // e.g., "example.com"
  url: string;                       // Full URL: "https://example.com/blog/seo-tips"
  path: string;                      // Path only: "/blog/seo-tips"
  title: string;                     // Page title from HTML or GSC
  
  // Page metadata
  pageType: 'homepage' | 'category' | 'product' | 'blog' | 'landing' | 'other';
  priority: 'high' | 'medium' | 'low';
  isActive: boolean;
  
  // Target keywords for this page
  primaryKeyword: string;            // Main target keyword
  secondaryKeywords: string[];       // 2-5 supporting keywords
  
  // GSC metrics (updated daily from cron)
  gscMetrics: {
    impressions: number;
    clicks: number;
    ctr: number;
    avgPosition: number;
    lastUpdated: Date;
  };
  
  // Tracking config
  trackRankings: boolean;            // Whether to check rankings
  checkFrequency: 'daily' | 'weekly' | 'monthly';  // How often to check
  
  createdAt: Date;
  updatedAt: Date;
}
```

### 2. Update Keywords Schema

```typescript
// api/src/models/Keyword.ts
interface Keyword {
  // ... existing fields ...
  
  // NEW: Link keywords to pages
  targetPageUrl?: string;            // Which page should rank for this keyword
  currentRankingUrl?: string;        // Which page actually ranks (from SERP)
  
  // NEW: Rank checking priority
  checkFrequency: 'daily' | 'weekly' | 'monthly';
  lastChecked?: Date;
  nextCheckDue?: Date;
}
```

### 3. Update Rankings Schema

```typescript
// api/src/models/Ranking.ts
interface Ranking {
  // ... existing fields ...
  
  // NEW: Track which page is ranking
  rankingUrl?: string;               // Full URL that appears in SERP
  isTargetPage: boolean;             // Does ranking URL match target page?
  
  // NEW: SERP details
  title?: string;                    // Title tag from SERP
  description?: string;              // Meta description from SERP
  sitelinks?: boolean;               // Has sitelinks?
  featuredSnippet?: boolean;         // Is featured snippet?
}
```

---

## Architecture Changes

### A. Page Discovery from GSC

```typescript
// api/src/services/gsc.service.ts

async discoverPages(domain: string): Promise<Page[]> {
  const pages: Page[] = [];
  
  // Fetch top 100 pages by clicks from GSC
  const response = await searchConsole.searchanalytics.query({
    siteUrl: `sc-domain:${domain}`,
    requestBody: {
      startDate: thirtyDaysAgo,
      endDate: today,
      dimensions: ['page'],
      rowLimit: 100,
      dimensionFilterGroups: [{
        filters: [{
          dimension: 'page',
          operator: 'includingRegex',
          expression: `^https?://${domain}/.*`
        }]
      }]
    }
  });
  
  for (const row of response.data.rows) {
    const pageUrl = row.keys[0];
    
    // Get top keyword for this page
    const pageKeywords = await getTopKeywordsForPage(domain, pageUrl);
    
    pages.push({
      domain,
      url: pageUrl,
      path: new URL(pageUrl).pathname,
      title: await fetchPageTitle(pageUrl),
      pageType: inferPageType(pageUrl),
      priority: calculatePriority(row.clicks, row.impressions),
      isActive: true,
      primaryKeyword: pageKeywords[0]?.keyword || '',
      secondaryKeywords: pageKeywords.slice(1, 6).map(k => k.keyword),
      gscMetrics: {
        impressions: row.impressions,
        clicks: row.clicks,
        ctr: row.ctr,
        avgPosition: row.position,
        lastUpdated: new Date()
      },
      trackRankings: row.clicks > 10, // Auto-track if getting traffic
      checkFrequency: row.clicks > 100 ? 'daily' : 'weekly',
      createdAt: new Date(),
      updatedAt: new Date()
    });
  }
  
  return pages;
}
```

### B. Smart Ranking Check Scheduler

**Instead of checking all keywords daily, prioritize by:**

```typescript
// api/src/cron/smart-rank-checker.ts

async function scheduleRankChecks() {
  const now = new Date();
  
  // Priority 1: High-priority pages due for daily check (limit: 50/day)
  const dailyChecks = await Keyword.find({
    checkFrequency: 'daily',
    nextCheckDue: { $lte: now },
    'page.priority': 'high'
  }).limit(50);
  
  // Priority 2: Medium-priority pages due for weekly check (limit: 100/week)
  const weeklyChecks = await Keyword.find({
    checkFrequency: 'weekly',
    nextCheckDue: { $lte: now },
    'page.priority': 'medium'
  }).limit(20); // 20/day × 7 days = 140/week
  
  // Priority 3: Low-priority pages due for monthly check
  const monthlyChecks = await Keyword.find({
    checkFrequency: 'monthly',
    nextCheckDue: { $lte: now }
  }).limit(10);
  
  // Check rankings in batches
  const allChecks = [...dailyChecks, ...weeklyChecks, ...monthlyChecks];
  await checkRankingsInBatches(allChecks, batchSize: 10);
  
  // Update next check dates
  for (const keyword of allChecks) {
    keyword.lastChecked = now;
    keyword.nextCheckDue = calculateNextCheckDate(keyword.checkFrequency);
    await keyword.save();
  }
}
```

### C. Page-Keyword Relationship

```typescript
// Frontend: New view showing page performance

// GET /api/pages/:domain
// Returns: List of pages with their keywords + rankings

interface PagePerformance {
  page: Page;
  keywords: {
    keyword: string;
    position?: number;
    previousPosition?: number;
    change: number;
    isRankingCorrectPage: boolean;  // Important!
  }[];
  totalImpressions: number;
  totalClicks: number;
  avgCTR: number;
  avgPosition: number;
}
```

---

## Storage Optimization

### Strategy 1: Aggregate Old Data

```typescript
// After 90 days, aggregate daily rankings to weekly
// After 1 year, aggregate weekly rankings to monthly

async function aggregateOldRankings() {
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
  
  // Group daily rankings into weekly averages
  await Ranking.aggregate([
    { $match: { date: { $lt: ninetyDaysAgo } } },
    { $group: {
      _id: {
        keyword: '$keyword',
        domain: '$domain',
        week: { $week: '$date' },
        year: { $year: '$date' }
      },
      avgPosition: { $avg: '$position' },
      maxPosition: { $min: '$position' },
      minPosition: { $max: '$position' }
    }},
    { $out: 'rankings_weekly' }  // Save to separate collection
  ]);
  
  // Delete original daily records
  await Ranking.deleteMany({ date: { $lt: ninetyDaysAgo } });
}
```

### Strategy 2: Limit History Retention

```typescript
// Keep detailed history based on priority
const retentionPolicies = {
  high: 365,      // Keep 1 year of daily data
  medium: 180,    // Keep 6 months
  low: 90         // Keep 3 months
};

// Cron job runs monthly
async function pruneOldRankings() {
  for (const [priority, days] of Object.entries(retentionPolicies)) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    await Ranking.deleteMany({
      'keyword.priority': priority,
      date: { $lt: cutoffDate }
    });
  }
}
```

---

## API Rate Limit Management

### Strategy 1: Batch Processing

```typescript
// Check 10 keywords every 30 seconds instead of all at once
async function checkRankingsInBatches(keywords: Keyword[], batchSize = 10) {
  const batches = chunk(keywords, batchSize);
  
  for (const batch of batches) {
    await Promise.all(
      batch.map(keyword => rankingService.checkPosition(keyword))
    );
    
    // Wait 30 seconds between batches (Google's rate limit: ~120/min)
    await sleep(30000);
  }
}
```

### Strategy 2: Proxy Rotation

```typescript
// Use residential proxies to distribute requests
const proxyPool = [
  'http://proxy1.example.com:8080',
  'http://proxy2.example.com:8080',
  'http://proxy3.example.com:8080'
];

let proxyIndex = 0;

async function checkPosition(keyword: string) {
  const proxy = proxyPool[proxyIndex % proxyPool.length];
  proxyIndex++;
  
  // Use different proxy for each request
  const response = await axios.get(`https://www.google.com/search?q=${keyword}`, {
    proxy: parseProxy(proxy),
    headers: { 'User-Agent': getRandomUserAgent() }
  });
  
  return extractPosition(response.data);
}
```

### Strategy 3: Use SerpAPI (Paid Alternative)

```typescript
// If budget allows, use SerpAPI ($50/month for 5,000 searches)
import { getJson } from 'serpapi';

async function checkPositionViaSerpAPI(keyword: string, domain: string) {
  const response = await getJson({
    engine: 'google',
    q: keyword,
    api_key: process.env.SERPAPI_KEY
  });
  
  // Find position of your domain in organic results
  const position = response.organic_results.findIndex(
    result => result.link.includes(domain)
  );
  
  return position >= 0 ? position + 1 : null;
}
```

---

## Frontend UI Changes

### New Page: Pages Dashboard

```typescript
// /app/domains/[domain]/pages/page.tsx

export default function PagesPage() {
  return (
    <div>
      <h1>Pages for {domain}</h1>
      
      {/* Stats cards */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total Pages" value={pages.length} />
        <StatCard label="High Priority" value={highPriorityCount} />
        <StatCard label="Getting Traffic" value={pagesWithClicks} />
        <StatCard label="Needs Optimization" value={lowCTRPages} />
      </div>
      
      {/* Pages table */}
      <table>
        <thead>
          <tr>
            <th>Page</th>
            <th>Primary Keyword</th>
            <th>Position</th>
            <th>Impressions</th>
            <th>Clicks</th>
            <th>CTR</th>
            <th>Priority</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {pages.map(page => (
            <tr key={page.url}>
              <td>
                <a href={page.url} target="_blank">{page.title}</a>
                <div className="text-xs text-gray-500">{page.path}</div>
              </td>
              <td>{page.primaryKeyword}</td>
              <td>
                <PositionBadge position={page.gscMetrics.avgPosition} />
              </td>
              <td>{page.gscMetrics.impressions.toLocaleString()}</td>
              <td>{page.gscMetrics.clicks.toLocaleString()}</td>
              <td>{(page.gscMetrics.ctr * 100).toFixed(1)}%</td>
              <td><PriorityBadge priority={page.priority} /></td>
              <td>
                <Link href={`/pages/${domain}/${encodeURIComponent(page.path)}`}>
                  View Details →
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

### New Page: Single Page Performance

```typescript
// /app/domains/[domain]/pages/[...path]/page.tsx

export default function PageDetailsPage() {
  return (
    <div>
      <h1>{page.title}</h1>
      <a href={page.url} target="_blank" className="text-blue-500">
        {page.url} ↗
      </a>
      
      {/* GSC metrics over time */}
      <section>
        <h2>Performance Trends (Last 90 Days)</h2>
        <LineChart data={gscHistoricalData} />
      </section>
      
      {/* Keywords this page ranks for */}
      <section>
        <h2>Ranking Keywords ({keywords.length})</h2>
        <table>
          <thead>
            <tr>
              <th>Keyword</th>
              <th>Position</th>
              <th>Is Target?</th>
              <th>Impressions</th>
              <th>Clicks</th>
              <th>CTR</th>
            </tr>
          </thead>
          <tbody>
            {keywords.map(kw => (
              <tr key={kw.keyword}>
                <td>{kw.keyword}</td>
                <td>
                  <PositionBadge position={kw.position} />
                </td>
                <td>
                  {kw.keyword === page.primaryKeyword ? (
                    <span className="text-green-600">✓ Primary</span>
                  ) : kw.secondaryKeywords.includes(kw.keyword) ? (
                    <span className="text-blue-600">✓ Secondary</span>
                  ) : (
                    <span className="text-gray-500">Bonus</span>
                  )}
                </td>
                <td>{kw.impressions.toLocaleString()}</td>
                <td>{kw.clicks.toLocaleString()}</td>
                <td>{(kw.ctr * 100).toFixed(1)}%</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      
      {/* Content recommendations */}
      <section>
        <h2>Optimization Recommendations</h2>
        <RecommendationsList page={page} keywords={keywords} />
      </section>
    </div>
  );
}
```

---

## Implementation Priority

### Phase 1: Core Page Tracking (Week 1)
1. ✅ Create `Page` schema
2. ✅ Build GSC page discovery
3. ✅ Update `Keyword` schema with page relationships
4. ✅ Create `/api/pages/:domain` endpoint
5. ✅ Build frontend pages dashboard

### Phase 2: Smart Scheduling (Week 2)
6. ✅ Implement `checkFrequency` logic
7. ✅ Build smart rank checker cron job
8. ✅ Add `nextCheckDue` calculation
9. ✅ Create priority-based batching

### Phase 3: Storage Optimization (Week 3)
10. ✅ Implement data aggregation cron
11. ✅ Add retention policies
12. ✅ Create `rankings_weekly` collection
13. ✅ Build data pruning job

### Phase 4: Scale Infrastructure (Week 4)
14. ✅ Add proxy rotation
15. ✅ Implement rate limit handling
16. ✅ Consider SerpAPI integration
17. ✅ Load test with 1000 keywords

---

## Cost Analysis: 100 Pages Website

### Scenario: 100 pages, 5 keywords each = 500 keywords

#### Option 1: DIY Rank Checking (Current System)
- **Daily checks:** 500 keywords × 30 days = 15,000 requests/month
- **Cost:** $0/month (self-hosted)
- **Risk:** IP bans, CAPTCHAs
- **Time:** 500 keywords × 3 seconds = 25 minutes/day

#### Option 2: Smart Scheduling (Proposed)
- **Daily checks:** 50 keywords (high priority)
- **Weekly checks:** 100 keywords (medium priority)
- **Monthly checks:** 350 keywords (low priority)
- **Total requests/month:** 50×30 + 100×4 + 350×1 = 2,250 requests
- **Cost:** $0/month
- **Time:** ~7 minutes/day average

#### Option 3: SerpAPI
- **Monthly searches:** 15,000
- **Cost:** $250/month (Enterprise plan)
- **Benefit:** No CAPTCHAs, reliable, instant results
- **ROI:** Worth it if managing 10+ clients

#### Option 4: Hybrid Approach (Recommended)
- **High-priority keywords (50):** SerpAPI daily = 1,500 searches/month
- **Medium/low-priority (450):** DIY with smart scheduling = 1,200 requests/month
- **Cost:** $50/month (SerpAPI Starter)
- **Best balance:** Reliable data for important keywords, $0 for the rest

---

## Recommended Next Steps

1. **Assess your needs:**
   - How many domains will you manage?
   - How many pages per domain?
   - What's your budget for rank tracking?

2. **Start with smart scheduling:**
   - Implement page-centric architecture
   - Prioritize high-traffic pages
   - Use daily/weekly/monthly check frequencies

3. **Monitor costs:**
   - Track API request counts
   - Watch for IP bans
   - Consider SerpAPI if scaling beyond 5 domains

4. **Optimize storage:**
   - Aggregate old data after 90 days
   - Implement retention policies
   - Use MongoDB's TTL indexes for automatic cleanup

---

## TL;DR: How to Track 100 Pages

**Architecture:**
- ✅ Create `Pages` collection linking URLs to keywords
- ✅ Track primary + secondary keywords per page
- ✅ Use smart scheduling: daily/weekly/monthly based on priority

**Storage:**
- ✅ Aggregate old rankings (daily → weekly → monthly)
- ✅ Retention: 1 year for high priority, 90 days for low

**Rate Limits:**
- ✅ Batch processing (10 keywords every 30 seconds)
- ✅ Proxy rotation for DIY checks
- ✅ Or use SerpAPI for reliable results

**Cost:**
- Free: DIY with smart scheduling (~2,250 requests/month)
- $50/month: Hybrid (SerpAPI for important keywords, DIY for rest)
- $250/month: Full SerpAPI (15,000 searches/month)

**Frontend:**
- New "Pages" section showing all 100 pages
- Per-page dashboard with keyword rankings
- GSC metrics trends
- Optimization recommendations

**Ready to implement? Start with Phase 1 (Page schema + discovery).**
