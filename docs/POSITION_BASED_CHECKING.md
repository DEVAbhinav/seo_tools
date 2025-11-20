# Position-Based Rank Checking Strategy

## Strategy: Smart Checking Based on Current Position

### Tiered Checking System
- **Daily checks (10%):** Top performers - positions 1-10
- **Weekly checks (20%):** Competitive zone - positions 11-30
- **Bi-weekly checks (70%):** Lower positions - 31+ or not ranking

### Bonus: Page-Level Bulk Check
- **Instant update:** Check all keywords for a page simultaneously when user requests page rank check

---

## Why This Works

### 1. Focus on Winnable Keywords
Keywords in positions 1-20 are:
- Already competitive (you're on page 1-2)
- **Worth optimizing** - small improvements = big traffic gains
- **Volatile** - competitors are also optimizing these

**Click-through rates by position:**
```
Position 1:  39.8% CTR  ← Daily tracking justified
Position 2:  18.7% CTR
Position 3:  10.2% CTR
Position 5:   7.2% CTR
Position 10:  2.5% CTR
Position 11:  2.2% CTR  ← Moving from 11→8 = +3x clicks
Position 20:  1.0% CTR
Position 21:  0.8% CTR  ← Minimal traffic, monthly check is fine
Position 30:  0.4% CTR
Position 50:  0.1% CTR
```

### 2. Ignore Noise
Keywords at position 50+ don't need daily tracking because:
- **No traffic:** Position 50 → 45 doesn't matter
- **Large movements only:** Only care if it jumps from 50 → 15
- **Monthly check sufficient:** Catches major changes without spam

### 3. Dramatic Cost Savings

**Example: 500 keywords total**

```
Typical ranking distribution:
┌─────────────────┬──────────┬─────────┬──────────────┐
│ Position Range  │ Keywords │ % Total │ Check Freq   │
├─────────────────┼──────────┼─────────┼──────────────┤
│ 1-10 (Top 10)   │ 50       │ 10%     │ Daily        │
│ 11-30 (Page 2-3)│ 100      │ 20%     │ Weekly       │
│ 31-100          │ 150      │ 30%     │ Bi-weekly    │
│ Not ranking     │ 200      │ 40%     │ Bi-weekly    │
└─────────────────┴──────────┴─────────┴──────────────┘

Monthly API calls breakdown:
- Daily (10%):     50 × 30 = 1,500
- Weekly (20%):    100 × 4 = 400
- Bi-weekly (70%): 350 × 2 = 700
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total: 2,600 requests/month

vs. All daily: 500 × 30 = 15,000 requests/month
Savings: 83% fewer requests! 🎉

Distribution by percentage:
10% checked 30 times = 300 total checks
20% checked 4 times  = 80 total checks  
70% checked 2 times  = 140 total checks
```

### 4. Actionable Data Only
- **Daily tracking** = Daily optimization decisions
- **Monthly tracking** = Trend monitoring
- Don't waste resources on data you won't act on

---

## Implementation

### Updated Cron Job Logic

```typescript
// api/src/cron/position-based-rank-checker.ts

import { Keyword } from '../models/Keyword';
import { rankingService } from '../services/ranking.service';

export async function positionBasedRankChecker() {
  const now = new Date();
  
  // Get keywords that need checking today
  const keywordsToCheck = await getKeywordsDueForCheck(now);
  
  console.log(`Checking ${keywordsToCheck.length} keywords...`);
  console.log(`- Daily (1-10): ${keywordsToCheck.filter(k => k.lastRanking?.position <= 10).length}`);
  console.log(`- Weekly (11-30): ${keywordsToCheck.filter(k => k.lastRanking?.position > 10 && k.lastRanking?.position <= 30).length}`);
  console.log(`- Bi-weekly (31+): ${keywordsToCheck.filter(k => !k.lastRanking?.position || k.lastRanking?.position > 30).length}`);
  
  // Check in batches to avoid rate limits
  await checkInBatches(keywordsToCheck, 10);
}

async function getKeywordsDueForCheck(now: Date): Promise<Keyword[]> {
  // Tiered strategy: Daily / Weekly / Bi-weekly
  
  // 1. Daily checks: Position 1-10 (Top 10) OR never checked
  const dailyKeywords = await Keyword.find({
    trackRankings: true,
    $or: [
      {
        'lastRanking.position': { $gte: 1, $lte: 10 },
        nextCheckDue: { $lte: now }
      },
      // Never checked before (establish baseline)
      {
        lastRanking: { $exists: false }
      }
    ]
  });
  
  // 2. Weekly checks: Position 11-30 (Page 2-3)
  const weeklyKeywords = await Keyword.find({
    trackRankings: true,
    'lastRanking.position': { $gte: 11, $lte: 30 },
    nextCheckDue: { $lte: now }
  });
  
  // 3. Bi-weekly checks: Position 31+ or not ranking
  const biweeklyKeywords = await Keyword.find({
    trackRankings: true,
    $or: [
      // Position 31+
      {
        'lastRanking.position': { $gt: 30 },
        nextCheckDue: { $lte: now }
      },
      // Not ranking at all
      {
        'lastRanking.position': null,
        lastChecked: { $exists: true }, // Already checked once
        nextCheckDue: { $lte: now }
      }
    ]
  });
  
  return [...dailyKeywords, ...weeklyKeywords, ...biweeklyKeywords];
}

async function checkInBatches(keywords: Keyword[], batchSize: number) {
  for (let i = 0; i < keywords.length; i += batchSize) {
    const batch = keywords.slice(i, i + batchSize);
    
    await Promise.all(
      batch.map(async (keyword) => {
        const position = await rankingService.checkPosition(
          keyword.domain,
          keyword.keyword
        );
        
        // Update keyword with new position
        keyword.lastRanking = { position, checkedAt: new Date() };
        keyword.lastChecked = new Date();
        
        // Schedule next check based on NEW position
        keyword.nextCheckDue = calculateNextCheck(position);
        
        await keyword.save();
      })
    );
    
    // Wait 30 seconds between batches (avoid rate limits)
    if (i + batchSize < keywords.length) {
      await sleep(30000);
    }
  }
}

function calculateNextCheck(position: number | null): Date {
  const now = new Date();
  
  if (!position || position > 30) {
    // Bi-weekly check for position 31+ or not ranking
    now.setDate(now.getDate() + 14);
  } else if (position >= 11 && position <= 30) {
    // Weekly check for position 11-30
    now.setDate(now.getDate() + 7);
  } else {
    // Daily check for top 10
    now.setDate(now.getDate() + 1);
  }
  
  return now;
}

function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================
// PAGE-LEVEL BULK CHECK
// ============================================

/**
 * Check all keywords for a specific page immediately
 * User-triggered from frontend
 */
export async function checkPageRankings(pageUrl: string): Promise<void> {
  console.log(`Bulk checking all keywords for page: ${pageUrl}`);
  
  // Get all keywords targeting this page
  const keywords = await Keyword.find({
    targetPageUrl: pageUrl,
    trackRankings: true
  });
  
  console.log(`Found ${keywords.length} keywords to check for this page`);
  
  // Check all keywords immediately (no waiting for schedule)
  const results = await Promise.all(
    keywords.map(async (keyword) => {
      const position = await rankingService.checkPosition(
        keyword.domain,
        keyword.keyword
      );
      
      // Update keyword
      keyword.lastRanking = { position, checkedAt: new Date() };
      keyword.lastChecked = new Date();
      keyword.nextCheckDue = calculateNextCheck(position);
      
      await keyword.save();
      
      return {
        keyword: keyword.keyword,
        position,
        previousPosition: keyword.lastRanking?.position
      };
    })
  );
  
  console.log(`✅ Checked ${results.length} keywords for ${pageUrl}`);
  
  return results;
}
```

### Updated Keyword Schema

```typescript
// api/src/models/Keyword.ts

interface Keyword {
  // ... existing fields ...
  
  // Last known ranking
  lastRanking?: {
    position: number | null;  // null = not in top 100
    checkedAt: Date;
  };
  
  // When to check next (calculated dynamically)
  nextCheckDue: Date;
  lastChecked?: Date;
  
  // NEW: Link to target page
  targetPageUrl?: string;  // Which page should rank for this keyword
  
  // Tracking config
  trackRankings: boolean;
}
```

### New API Endpoint: Bulk Page Check

```typescript
// api/src/routes/rankings.routes.ts

import { checkPageRankings } from '../cron/position-based-rank-checker';

// POST /api/rankings/check-page
router.post('/check-page', async (req, res) => {
  try {
    const { pageUrl } = req.body;
    
    if (!pageUrl) {
      return res.status(400).json({ error: 'pageUrl is required' });
    }
    
    // Trigger bulk check for all keywords on this page
    const results = await checkPageRankings(pageUrl);
    
    res.json({
      success: true,
      pageUrl,
      keywordsChecked: results.length,
      results
    });
  } catch (error) {
    console.error('Error checking page rankings:', error);
    res.status(500).json({ error: 'Failed to check page rankings' });
  }
});
```

### Cron Schedule

```typescript
// api/src/index.ts

import cron from 'node-cron';
import { positionBasedRankChecker } from './cron/position-based-rank-checker';

// Run every day at 3 AM
cron.schedule('0 3 * * *', async () => {
  console.log('Starting position-based rank checker...');
  await positionBasedRankChecker();
});
```

---

## Advanced: Dynamic Adjustment

### Auto-adjust checking frequency based on volatility

```typescript
function calculateNextCheck(keyword: Keyword): Date {
  const now = new Date();
  const position = keyword.lastRanking?.position;
  
  // Not ranking or position 21+
  if (!position || position > 20) {
    return addDays(now, 30); // Monthly
  }
  
  // Analyze position history volatility
  const recentHistory = await Ranking.find({
    keyword: keyword._id,
    date: { $gte: addDays(now, -7) }
  }).sort({ date: -1 }).limit(7);
  
  if (recentHistory.length >= 3) {
    const positions = recentHistory.map(r => r.position);
    const volatility = Math.max(...positions) - Math.min(...positions);
    
    // High volatility (5+ position changes in 7 days)
    if (volatility >= 5) {
      return addDays(now, 1); // Check daily
    }
    
    // Low volatility (stable position)
    if (volatility <= 1 && position >= 11) {
      return addDays(now, 3); // Check every 3 days
    }
  }
  
  // Default: Daily for top 20
  return addDays(now, 1);
}
```

---

## Smart Promotion/Demotion

### What happens when keywords move between tiers?

```typescript
async function handlePositionChange(keyword: Keyword, newPosition: number | null) {
  const oldPosition = keyword.lastRanking?.position;
  
  // PROMOTION: Moved into top 20 (start daily tracking)
  if (oldPosition && oldPosition > 20 && newPosition && newPosition <= 20) {
    console.log(`🎉 Keyword "${keyword.keyword}" promoted to top 20! (${oldPosition} → ${newPosition})`);
    
    // Send notification (optional)
    await notifyUser({
      type: 'keyword_promotion',
      keyword: keyword.keyword,
      oldPosition,
      newPosition,
      domain: keyword.domain
    });
  }
  
  // DEMOTION: Dropped out of top 20 (switch to monthly)
  if (oldPosition && oldPosition <= 20 && newPosition && newPosition > 20) {
    console.log(`⚠️ Keyword "${keyword.keyword}" dropped out of top 20 (${oldPosition} → ${newPosition})`);
    
    await notifyUser({
      type: 'keyword_demotion',
      keyword: keyword.keyword,
      oldPosition,
      newPosition,
      domain: keyword.domain
    });
  }
  
  // BIG WIN: Entered top 10
  if (oldPosition && oldPosition > 10 && newPosition && newPosition <= 10) {
    console.log(`🚀 Keyword "${keyword.keyword}" reached top 10! (${oldPosition} → ${newPosition})`);
    
    await notifyUser({
      type: 'top_10_achievement',
      keyword: keyword.keyword,
      oldPosition,
      newPosition,
      domain: keyword.domain
    });
  }
}
```

---

## Frontend UI Updates

### Dashboard: Show Checking Frequency

```typescript
// /app/rankings/[domain]/page.tsx

<table>
  <thead>
    <tr>
      <th>Keyword</th>
      <th>Position</th>
      <th>Change</th>
      <th>Check Frequency</th>
      <th>Next Check</th>
      <th>Actions</th>
    </tr>
  </thead>
  <tbody>
    {keywords.map(kw => (
      <tr key={kw._id}>
        <td>{kw.keyword}</td>
        <td>
          <PositionBadge position={kw.lastRanking?.position} />
        </td>
        <td>
          <ChangeIndicator 
            current={kw.lastRanking?.position}
            previous={kw.previousPosition}
          />
        </td>
        <td>
          {/* Show frequency based on position */}
          {kw.lastRanking?.position <= 10 ? (
            <span className="text-green-600 flex items-center gap-1">
              <span className="text-lg">🔄</span> Daily
            </span>
          ) : kw.lastRanking?.position <= 30 ? (
            <span className="text-blue-600 flex items-center gap-1">
              <span className="text-lg">📅</span> Weekly
            </span>
          ) : (
            <span className="text-gray-500 flex items-center gap-1">
              <span className="text-lg">📆</span> Bi-weekly
            </span>
          )}
        </td>
        <td>
          {/* Show next check date */}
          <span className="text-sm text-gray-600">
            {formatDistanceToNow(kw.nextCheckDue)}
          </span>
        </td>
        <td>
          {/* Manual check button */}
          <button onClick={() => checkNow(kw._id)}>
            Check Now
          </button>
        </td>
      </tr>
    ))}
  </tbody>
</table>
```

### NEW: Page-Level Bulk Check UI

```typescript
// /app/domains/[domain]/pages/[...path]/page.tsx

export default function PageDetailsPage() {
  const [checking, setChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);
  
  async function checkAllKeywords() {
    setChecking(true);
    
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/rankings/check-page`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pageUrl: page.url })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setLastCheck(new Date());
        // Refresh page data
        await refreshPageData();
        
        alert(`✅ Checked ${data.keywordsChecked} keywords for this page!`);
      }
    } catch (error) {
      alert('Error checking rankings: ' + error.message);
    } finally {
      setChecking(false);
    }
  }
  
  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1>{page.title}</h1>
        
        {/* Bulk check button */}
        <button
          onClick={checkAllKeywords}
          disabled={checking}
          className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:opacity-50"
        >
          {checking ? (
            <>
              <span className="inline-block animate-spin mr-2">⟳</span>
              Checking...
            </>
          ) : (
            <>
              <span className="mr-2">🚀</span>
              Check All Keywords Now
            </>
          )}
        </button>
      </div>
      
      {lastCheck && (
        <div className="bg-green-50 border border-green-200 rounded p-3 mb-4">
          ✅ Last bulk check: {formatDistanceToNow(lastCheck)} ago
        </div>
      )}
      
      <a href={page.url} target="_blank" className="text-blue-500">
        {page.url} ↗
      </a>
      
      {/* Keywords table */}
      <section className="mt-8">
        <h2>Ranking Keywords ({keywords.length})</h2>
        <table>
          {/* ... keyword rows ... */}
        </table>
      </section>
    </div>
  );
}
```

### Settings: Configurable Threshold

```typescript
// /app/domains/[domain]/settings/page.tsx

<form>
  <h2>Rank Checking Settings</h2>
  
  <div>
    <label>Daily Check Threshold (Position)</label>
    <input 
      type="number" 
      name="dailyCheckThreshold"
      defaultValue={20}
      min={1}
      max={100}
    />
    <p className="text-sm text-gray-600">
      Keywords at this position or better will be checked daily
    </p>
  </div>
  
  <div>
    <label>Monthly Check for Position 21+</label>
    <input type="checkbox" name="enableMonthlyCheck" defaultChecked />
    <p className="text-sm text-gray-600">
      Keywords beyond daily threshold will be checked monthly
    </p>
  </div>
  
  <button type="submit">Save Settings</button>
</form>
```

---

## Cost Comparison

### Scenario: 500 keywords, 100 pages website

| Strategy | Daily | Weekly | Bi-weekly/Monthly | Total/Month | Cost |
|----------|-------|--------|-------------------|-------------|------|
| **All Daily** | 500 | 0 | 0 | 15,000 | $250/mo (SerpAPI) or IP bans |
| **Priority-Based** | 150 | 0 | 350 | 4,850 | $50/mo |
| **Position-Based Original** | 70 | 0 | 430 | 2,530 | $0/mo ✅ |
| **Tiered (10/20/70)** | 50 | 100 | 350 | 2,600 | $0/mo ✅ |

**Calculation for Tiered:**
- Daily (10%): 50 × 30 = 1,500
- Weekly (20%): 100 × 4 = 400
- Bi-weekly (70%): 350 × 2 = 700
- **Total: 2,600/month**

**Plus page-level bulk checks:** User-triggered, not scheduled. Estimated +200-500 additional checks/month for manual page audits.

**Your tiered approach is optimal!** Saves 83% vs all daily, with more granular control than binary daily/monthly.

---

## When to Check Each Keyword

```
Position 1-10:   🔄 Daily      (Top 10 - every change matters)
Position 11-30:  📅 Weekly     (Page 2-3 - competitive zone)
Position 31-50:  📆 Bi-weekly  (Lower page - trend monitoring)
Position 51-100: � Bi-weekly  (Minimal traffic)
Not ranking:     � Bi-weekly  (Watch for breakthroughs)

Special: Page Check 🚀 Instant   (User-triggered bulk check)
```

## Distribution Target

```
Total keywords: 500

Daily (10%):     50 keywords  = Top 10 positions
Weekly (20%):    100 keywords = Positions 11-30
Bi-weekly (70%): 350 keywords = Positions 31+ or not ranking
```

---

## Edge Cases

### 1. New Keywords (Never Checked)
**Solution:** Check immediately, then assign frequency based on result
```typescript
if (!keyword.lastChecked) {
  // First check: Do it now to establish baseline
  const position = await checkPosition(keyword);
  keyword.nextCheckDue = calculateNextCheck(position);
}
```

### 2. Manual Check Request
**Solution:** Allow manual checks but don't change schedule
```typescript
// POST /api/rankings/:domain/check-keyword/:keywordId
async function manualCheck(keywordId: string) {
  const keyword = await Keyword.findById(keywordId);
  const position = await checkPosition(keyword);
  
  // Update position but keep scheduled nextCheckDue
  keyword.lastRanking = { position, checkedAt: new Date() };
  await keyword.save();
  
  return position;
}
```

### 3. Page-Level Bulk Check
**Solution:** Check all keywords for a page instantly, update schedule based on new positions
```typescript
// POST /api/rankings/check-page
async function bulkCheckPage(pageUrl: string) {
  const keywords = await Keyword.find({ targetPageUrl: pageUrl });
  
  // Check all keywords immediately (don't wait for schedule)
  const results = await Promise.all(
    keywords.map(kw => checkPosition(kw.domain, kw.keyword))
  );
  
  // Update all keywords with new positions and schedules
  for (let i = 0; i < keywords.length; i++) {
    keywords[i].lastRanking = { position: results[i], checkedAt: new Date() };
    keywords[i].nextCheckDue = calculateNextCheck(results[i]);
    await keywords[i].save();
  }
  
  return results;
}
```

### 4. Keyword Drops to 100+ (Not Found)
**Solution:** Still check bi-weekly to catch comeback
```typescript
if (!position || position > 100) {
  keyword.lastRanking = { position: null, checkedAt: new Date() };
  keyword.nextCheckDue = addDays(now, 14); // Check bi-weekly
}
```

---

## Implementation Steps

### Phase 1: Update Schema (30 min)
1. Add `lastRanking` field to Keyword schema
2. Add `nextCheckDue` field
3. Migration script to set initial values

### Phase 2: Build Cron Job (1-2 hours)
4. Create `position-based-rank-checker.ts`
5. Implement `getKeywordsDueForCheck()`
6. Implement `calculateNextCheck()`
7. Test with 10 keywords

### Phase 3: Frontend Updates (1 hour)
8. Show check frequency in rankings table
9. Add "Next check" column
10. Update stats to show daily vs monthly counts

### Phase 4: Testing (1 hour)
11. Test promotion (keyword moves 25→15)
12. Test demotion (keyword moves 15→25)
13. Verify monthly keywords don't get checked daily

---

## Recommended Configuration

```typescript
// config/rank-checking.ts

export const RANK_CHECK_CONFIG = {
  // Position thresholds for tiered checking
  DAILY_CHECK_THRESHOLD: 10,      // Positions 1-10
  WEEKLY_CHECK_THRESHOLD: 30,     // Positions 11-30
  // Positions 31+ get bi-weekly checks
  
  // Check intervals (in days)
  DAILY_INTERVAL: 1,
  WEEKLY_INTERVAL: 7,
  BIWEEKLY_INTERVAL: 14,
  
  // Distribution targets (for monitoring)
  TARGET_DAILY_PERCENT: 10,       // 10% of keywords
  TARGET_WEEKLY_PERCENT: 20,      // 20% of keywords
  TARGET_BIWEEKLY_PERCENT: 70,    // 70% of keywords
  
  // Max keywords to check per batch (rate limiting)
  BATCH_SIZE: 10,
  
  // Delay between batches (milliseconds)
  BATCH_DELAY_MS: 30000,
  
  // Check new keywords immediately
  CHECK_NEW_KEYWORDS_IMMEDIATELY: true,
  
  // Page-level bulk check settings
  MAX_KEYWORDS_PER_PAGE_BULK_CHECK: 50,  // Limit for safety
  PAGE_BULK_CHECK_BATCH_SIZE: 5,         // Check 5 at a time
  
  // Send notifications for position changes
  NOTIFY_ON_PROMOTION: true,
  NOTIFY_ON_TOP_10: true,
  NOTIFY_ON_DEMOTION: true,
  NOTIFY_ON_TIER_CHANGE: true  // When keyword moves between daily/weekly/biweekly
};
```

---

## TL;DR

**Your tiered strategy with page-level bulk checks is perfect! Here's why:**

✅ **Three-tier checking:**
- 10% daily (positions 1-10) = Focus on top performers
- 20% weekly (positions 11-30) = Monitor competitive zone
- 70% bi-weekly (positions 31+) = Track trends efficiently

✅ **Page-level bulk check:**
- Check all keywords for a page instantly when user requests
- Updates all keyword schedules based on new positions
- Perfect for after publishing/optimizing content

✅ **Cost savings:**
- 2,600 requests/month (vs 15,000 if all daily)
- 83% fewer API calls
- $0/month cost (stays within DIY rate limits)

✅ **Smart distribution:**
- Automatically adjusts as keywords move between tiers
- No manual priority setting required
- More granular than binary daily/monthly

**Implementation:** 2-3 hours total
1. Update Keyword schema (add `targetPageUrl`, `lastRanking`, `nextCheckDue`)
2. Build tiered cron job with daily/weekly/bi-weekly logic
3. Add `/api/rankings/check-page` endpoint for bulk checks
4. Update frontend to show check frequency badges
5. Add "Check All Keywords" button to page details

**Ready to implement?**
