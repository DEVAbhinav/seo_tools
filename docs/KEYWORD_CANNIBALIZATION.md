# Handling Multiple Pages Ranking for Same Keyword

## The Problem: Keyword Cannibalization

**Scenario:** You have 3 blog posts all targeting "SEO tips":
- `/blog/seo-tips-beginners` - Position 15
- `/blog/advanced-seo-tips` - Position 22
- `/blog/seo-tips-2024` - Position 8 ← **Winner!**

**Issues:**
1. Which page should get tracked?
2. Position changes between pages = false alerts
3. Google keeps switching which page ranks = volatility
4. Wastes API calls checking same keyword 3 times

---

## Solution: Track All Instances + Designate Primary

### Schema Changes

```typescript
// api/src/models/schemas.ts

export interface KeywordDocument {
  // ... existing fields ...
  
  // Multi-page tracking
  targetPages: Array<{
    url: string;
    isPrimary: boolean;          // Which page is the main target?
    currentPosition: number | null;
    lastChecked: Date;
  }>;
  
  // Best ranking among all pages (for sorting/filtering)
  bestPosition: number | null;
  bestRankingUrl: string | null;
  
  // Cannibalization detection
  hasCannibalization: boolean;   // Multiple pages ranking?
  cannibalizationScore: number;  // How bad? (0-100)
}
```

### Detection Logic

```typescript
// api/src/services/cannibalization-detector.ts

interface CannibalizedKeyword {
  keyword: string;
  pages: Array<{
    url: string;
    position: number;
    isPrimary: boolean;
  }>;
  recommendation: string;
}

export async function detectCannibalization(
  domain: string, 
  keyword: string
): Promise<CannibalizedKeyword | null> {
  
  // Check Google SERP for all pages from your domain
  const serpResults = await checkSERP(keyword);
  const yourPages = serpResults.filter(r => r.domain === domain);
  
  if (yourPages.length <= 1) {
    return null; // No cannibalization
  }
  
  // Multiple pages ranking - calculate cannibalization score
  const positionSpread = Math.max(...yourPages.map(p => p.position)) - 
                         Math.min(...yourPages.map(p => p.position));
  
  const cannibalizationScore = calculateScore(yourPages);
  
  return {
    keyword,
    pages: yourPages,
    recommendation: getRecommendation(yourPages, cannibalizationScore)
  };
}

function calculateScore(pages: Array<{ position: number }>): number {
  // Higher score = worse cannibalization
  
  const avgPosition = pages.reduce((sum, p) => sum + p.position, 0) / pages.length;
  const positionSpread = Math.max(...pages.map(p => p.position)) - 
                         Math.min(...pages.map(p => p.position));
  
  // Severe if:
  // - Multiple pages on page 1 (positions 1-10)
  // - Wide spread (e.g., position 5 and position 20)
  
  let score = 0;
  
  // Multiple pages in top 10 = severe
  const topTenPages = pages.filter(p => p.position <= 10);
  if (topTenPages.length >= 2) {
    score += 50;
  }
  
  // Wide position spread = competing
  if (positionSpread > 10) {
    score += 30;
  }
  
  // Number of pages factor
  score += (pages.length - 1) * 10;
  
  return Math.min(score, 100);
}

function getRecommendation(
  pages: Array<{ url: string; position: number; isPrimary: boolean }>,
  score: number
): string {
  const bestPage = pages.reduce((best, p) => 
    p.position < best.position ? p : best
  );
  
  if (score >= 70) {
    return `🚨 SEVERE: Consolidate content. ${bestPage.url} ranks best (#${bestPage.position}). Consider 301 redirecting other pages or adding canonical tags.`;
  } else if (score >= 40) {
    return `⚠️ MODERATE: ${bestPage.url} ranks best (#${bestPage.position}). Review content overlap and differentiate pages better.`;
  } else {
    return `ℹ️ MINOR: ${bestPage.url} ranks best (#${bestPage.position}). Pages are sufficiently differentiated.`;
  }
}
```

---

## Rank Checking Strategy

### Option 1: Track Best Ranking Page Only (Recommended)

```typescript
async function checkKeywordWithMultiplePages(
  domain: string,
  keyword: KeywordDocument
): Promise<void> {
  
  // Check SERP once
  const serpResults = await checkSERP(keyword.keyword);
  const yourPages = serpResults.filter(r => r.domain === domain);
  
  if (yourPages.length === 0) {
    // Not ranking at all
    await updateKeyword(keyword._id, {
      bestPosition: null,
      bestRankingUrl: null,
      hasCannibalization: false,
      'lastRanking.position': null
    });
    return;
  }
  
  // Find best ranking page
  const bestPage = yourPages.reduce((best, p) => 
    p.position < best.position ? p : best
  );
  
  // Update keyword with best position
  await updateKeyword(keyword._id, {
    bestPosition: bestPage.position,
    bestRankingUrl: bestPage.url,
    hasCannibalization: yourPages.length > 1,
    cannibalizationScore: yourPages.length > 1 
      ? calculateScore(yourPages) 
      : 0,
    'lastRanking.position': bestPage.position,
    'lastRanking.checkedAt': new Date(),
    targetPages: yourPages.map(p => ({
      url: p.url,
      isPrimary: p.url === keyword.targetPageUrl,
      currentPosition: p.position,
      lastChecked: new Date()
    }))
  });
  
  // Use best position for tier assignment
  const nextCheck = calculateNextCheck(bestPage.position);
  await updateKeyword(keyword._id, { nextCheckDue: nextCheck });
}
```

**Benefits:**
- ✅ Only 1 API call per keyword (not 3)
- ✅ Track best performing page
- ✅ Still detect cannibalization
- ✅ Use best position for scheduling

---

## Frontend UI Changes

### Keywords List with Cannibalization Warnings

```typescript
// /app/domains/[domain]/keywords/page.tsx

<table>
  <thead>
    <tr>
      <th>Keyword</th>
      <th>Best Position</th>
      <th>Ranking Pages</th>
      <th>Status</th>
      <th>Actions</th>
    </tr>
  </thead>
  <tbody>
    {keywords.map(kw => (
      <tr key={kw._id}>
        <td>{kw.keyword}</td>
        <td>
          <PositionBadge position={kw.bestPosition} />
        </td>
        <td>
          {kw.hasCannibalization ? (
            <div className="flex items-center gap-2">
              <span className="text-orange-400">
                {kw.targetPages.length} pages
              </span>
              <button 
                onClick={() => viewCannibalization(kw)}
                className="text-xs text-blue-400 hover:text-blue-300"
              >
                View Details →
              </button>
            </div>
          ) : (
            <span className="text-slate-500">1 page</span>
          )}
        </td>
        <td>
          {kw.hasCannibalization && (
            <CannibalizedBadge score={kw.cannibalizationScore} />
          )}
        </td>
        <td>
          <Link href={`/keywords/${kw._id}/cannibalization`}>
            Fix Issues
          </Link>
        </td>
      </tr>
    ))}
  </tbody>
</table>

function CannibalizedBadge({ score }: { score: number }) {
  if (score >= 70) {
    return (
      <span className="px-2 py-1 rounded bg-red-900/30 text-red-400 text-xs">
        🚨 Severe
      </span>
    );
  } else if (score >= 40) {
    return (
      <span className="px-2 py-1 rounded bg-orange-900/30 text-orange-400 text-xs">
        ⚠️ Moderate
      </span>
    );
  } else {
    return (
      <span className="px-2 py-1 rounded bg-blue-900/30 text-blue-400 text-xs">
        ℹ️ Minor
      </span>
    );
  }
}
```

### Cannibalization Details Page

```typescript
// /app/keywords/[id]/cannibalization/page.tsx

export default function CannibalizationPage() {
  return (
    <div>
      <h1>Keyword Cannibalization: "{keyword.keyword}"</h1>
      
      <div className="bg-orange-950/30 border border-orange-500 rounded-lg p-4 mb-6">
        <div className="flex items-start gap-3">
          <span className="text-2xl">⚠️</span>
          <div>
            <div className="font-medium text-orange-400">
              {keyword.targetPages.length} pages are competing for this keyword
            </div>
            <div className="text-sm text-orange-300 mt-1">
              {keyword.recommendation}
            </div>
          </div>
        </div>
      </div>
      
      <h2>Ranking Pages</h2>
      <table>
        <thead>
          <tr>
            <th>Page</th>
            <th>Position</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {keyword.targetPages
            .sort((a, b) => a.currentPosition - b.currentPosition)
            .map(page => (
              <tr key={page.url}>
                <td>
                  <a href={page.url} target="_blank" className="text-blue-400">
                    {page.url}
                  </a>
                  {page.isPrimary && (
                    <span className="ml-2 text-xs bg-blue-900/30 text-blue-400 px-2 py-0.5 rounded">
                      Primary Target
                    </span>
                  )}
                </td>
                <td>
                  <PositionBadge position={page.currentPosition} />
                </td>
                <td>
                  {page.currentPosition === keyword.bestPosition ? (
                    <span className="text-green-400">✓ Best Performer</span>
                  ) : (
                    <span className="text-slate-400">Lower Rank</span>
                  )}
                </td>
                <td>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => setAsPrimary(page.url)}
                      className="text-xs text-blue-400"
                    >
                      Set as Primary
                    </button>
                    <button 
                      onClick={() => removeFromTracking(page.url)}
                      className="text-xs text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                </td>
              </tr>
            ))}
        </tbody>
      </table>
      
      <h2>Recommended Actions</h2>
      <div className="space-y-4">
        <ActionCard
          icon="🎯"
          title="Option 1: Consolidate Content"
          description="Merge all pages into the best performer. 301 redirect others."
          pros={["Strongest signal to Google", "No duplicate content", "All link equity to one page"]}
          cons={["Lose individual page URLs", "Requires content rewriting"]}
        />
        
        <ActionCard
          icon="🔗"
          title="Option 2: Canonical Tags"
          description="Keep all pages but use canonical tags pointing to best performer."
          pros={["Keep all URLs active", "Easy to implement", "Consolidates ranking signals"]}
          cons={["Google may ignore", "Doesn't fix user confusion"]}
        />
        
        <ActionCard
          icon="✏️"
          title="Option 3: Differentiate Content"
          description="Rewrite pages to target different aspects/user intents."
          pros={["Keep all pages", "Target more keywords", "Better user experience"]}
          cons={["Most work required", "May still cannibalize"]}
        />
      </div>
    </div>
  );
}
```

---

## Updated Rank Checking Flow

### Modified Position-Based Checker

```typescript
// api/src/cron/position-based-rank-checker.ts

async function checkInBatches(keywords: KeywordDocument[], batchSize: number): Promise<void> {
  // ... existing code ...
  
  for (const keyword of batch) {
    try {
      // Check SERP once
      const serpResults = await rankService.checkRank(domain, keyword.keyword);
      
      // NEW: Extract ALL pages from your domain in results
      const allResults = await rankService.getAllDomainResults(domain, keyword.keyword);
      
      if (allResults.length === 0) {
        // Not ranking at all
        await updateKeyword(keyword._id, {
          bestPosition: null,
          bestRankingUrl: null,
          hasCannibalization: false,
          'lastRanking.position': null
        });
        continue;
      }
      
      // Find best position
      const bestResult = allResults[0]; // Already sorted by position
      
      // Detect cannibalization
      const hasCannibalization = allResults.length > 1;
      const cannibalizationScore = hasCannibalization 
        ? calculateScore(allResults) 
        : 0;
      
      // Update keyword
      await keywordsCollection.updateOne(
        { _id: keyword._id },
        {
          $set: {
            bestPosition: bestResult.position,
            bestRankingUrl: bestResult.url,
            hasCannibalization,
            cannibalizationScore,
            targetPages: allResults.map(r => ({
              url: r.url,
              isPrimary: r.url === keyword.targetPageUrl,
              currentPosition: r.position,
              lastChecked: new Date()
            })),
            'lastRanking.position': bestResult.position,
            'lastRanking.checkedAt': new Date(),
            nextCheckDue: calculateNextCheck(bestResult.position),
            lastChecked: new Date(),
            updatedAt: new Date()
          }
        }
      );
      
      // Log cannibalization
      if (hasCannibalization) {
        console.log(
          `⚠️ CANNIBALIZATION: "${keyword.keyword}" ranks on ${allResults.length} pages. ` +
          `Best: ${bestResult.url} (#${bestResult.position})`
        );
      }
      
    } catch (error) {
      console.error(`Error checking keyword "${keyword.keyword}":`, error);
    }
  }
}
```

### Updated Rank Tracking Service

```typescript
// api/src/services/rank-tracking.service.ts

export class RankTrackingService {
  
  /**
   * Get ALL results from a domain (not just first)
   */
  async getAllDomainResults(
    domain: string, 
    keyword: string
  ): Promise<Array<{ url: string; position: number; title: string }>> {
    
    const browser = await this.getBrowser();
    const page = await browser.newPage();
    
    await page.goto(`https://www.google.com/search?q=${encodeURIComponent(keyword)}&num=100`);
    
    // Extract all organic results
    const results = await page.evaluate((targetDomain) => {
      const allResults: Array<{ url: string; position: number; title: string }> = [];
      const resultElements = document.querySelectorAll('#search .g');
      
      let position = 1;
      resultElements.forEach((el: any) => {
        const linkElement = el.querySelector('a[href]');
        if (linkElement) {
          const href = linkElement.getAttribute('href') || '';
          const title = el.querySelector('h3')?.textContent || '';
          
          // Skip ads
          if (!href.includes('google.com') && !href.includes('/aclk?')) {
            try {
              const url = new URL(href);
              const resultDomain = url.hostname.replace('www.', '');
              
              // Check if this is our domain
              if (resultDomain === targetDomain || resultDomain.endsWith(`.${targetDomain}`)) {
                allResults.push({
                  url: href,
                  position,
                  title
                });
              }
              
              position++;
            } catch (e) {
              // Invalid URL
            }
          }
        }
      });
      
      return allResults;
    }, domain.replace('www.', ''));
    
    await page.close();
    
    return results.sort((a, b) => a.position - b.position);
  }
}
```

---

## API Response Changes

### GET /api/rankings/:domain

```json
{
  "domain": "example.com",
  "stats": {
    "totalTracked": 100,
    "cannibalized": 12,
    "severeIssues": 3
  },
  "rankings": [
    {
      "keyword": "seo tips",
      "bestPosition": 8,
      "bestRankingUrl": "https://example.com/blog/seo-tips-2024",
      "hasCannibalization": true,
      "cannibalizationScore": 65,
      "targetPages": [
        {
          "url": "https://example.com/blog/seo-tips-2024",
          "currentPosition": 8,
          "isPrimary": true
        },
        {
          "url": "https://example.com/blog/seo-tips-beginners",
          "currentPosition": 15,
          "isPrimary": false
        },
        {
          "url": "https://example.com/blog/advanced-seo-tips",
          "currentPosition": 22,
          "isPrimary": false
        }
      ]
    }
  ]
}
```

---

## Benefits of This Approach

### ✅ Cost Efficient
- **1 API call per keyword** (not 1 per page)
- Still detects all ranking pages
- Uses best position for tier assignment

### ✅ Actionable Insights
- Identifies cannibalization automatically
- Calculates severity score
- Provides recommendations
- Shows which page performs best

### ✅ Better Tracking
- Track best position (what matters most)
- Monitor all competing pages
- Detect when cannibalization appears/disappears
- Historical tracking of position shifts between pages

### ✅ Proper Scheduling
- Use best position for daily/weekly/bi-weekly tiers
- Don't penalize keyword for having multiple pages
- If best page is #5 → daily checks
- Even if other pages are #50

---

## Migration Script

```typescript
// One-time migration to add cannibalization fields

const db = await getDatabase();
const keywords = db.collection('keywords');

await keywords.updateMany(
  {},
  {
    $set: {
      bestPosition: null,
      bestRankingUrl: null,
      hasCannibalization: false,
      cannibalizationScore: 0,
      targetPages: []
    }
  }
);

console.log('Migration complete - run first rank check to populate data');
```

---

## Summary

**Problem:** Multiple pages ranking for same keyword  
**Solution:** Track all, use best position for scheduling  
**Cost:** Same API calls (1 per keyword, not 1 per page)  
**Benefit:** Detect cannibalization + optimize accordingly  

**Key Insight:** The best position is what matters for tracking. Other pages are just noise unless you want to fix cannibalization.
