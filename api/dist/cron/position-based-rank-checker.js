import { getDatabase } from '../config/database';
import { RankTrackingService } from '../services/rank-tracking.service';
import { DatabaseRepository } from '../models/repository';
// Configuration
const RANK_CHECK_CONFIG = {
    DAILY_CHECK_THRESHOLD: 10, // Positions 1-10
    WEEKLY_CHECK_THRESHOLD: 30, // Positions 11-30
    DAILY_INTERVAL: 1,
    WEEKLY_INTERVAL: 7,
    BIWEEKLY_INTERVAL: 14,
    BATCH_SIZE: 10,
    BATCH_DELAY_MS: 30000,
    CHECK_NEW_KEYWORDS_IMMEDIATELY: true,
    MAX_KEYWORDS_PER_PAGE_BULK_CHECK: 50,
    PAGE_BULK_CHECK_BATCH_SIZE: 5,
};
/**
 * Main cron job: Check keywords based on position-based schedule
 * Runs daily at 3 AM
 */
export async function positionBasedRankChecker() {
    const now = new Date();
    console.log(`[${now.toISOString()}] Starting position-based rank checker...`);
    try {
        // Get keywords that need checking today
        const keywordsToCheck = await getKeywordsDueForCheck(now);
        if (keywordsToCheck.length === 0) {
            console.log('No keywords due for checking today');
            return;
        }
        // Log distribution
        const daily = keywordsToCheck.filter(k => k.lastRanking?.position && k.lastRanking.position <= 10).length;
        const weekly = keywordsToCheck.filter(k => k.lastRanking?.position && k.lastRanking.position > 10 && k.lastRanking.position <= 30).length;
        const biweekly = keywordsToCheck.length - daily - weekly;
        console.log(`Checking ${keywordsToCheck.length} keywords:`);
        console.log(`  - Daily (1-10): ${daily}`);
        console.log(`  - Weekly (11-30): ${weekly}`);
        console.log(`  - Bi-weekly (31+): ${biweekly}`);
        // Check in batches to avoid rate limits
        await checkInBatches(keywordsToCheck, RANK_CHECK_CONFIG.BATCH_SIZE);
        console.log(`✅ Rank checking complete!`);
    }
    catch (error) {
        console.error('Error in position-based rank checker:', error);
        throw error;
    }
}
/**
 * Get keywords that are due for checking based on position-based schedule
 */
async function getKeywordsDueForCheck(now) {
    const db = await getDatabase();
    const keywords = db.collection('keywords');
    // 1. Daily checks: Position 1-10 OR never checked before
    const dailyKeywords = await keywords.find({
        isTracked: true,
        $or: [
            {
                'lastRanking.position': { $gte: 1, $lte: RANK_CHECK_CONFIG.DAILY_CHECK_THRESHOLD },
                nextCheckDue: { $lte: now }
            },
            // Never checked before (establish baseline)
            {
                lastRanking: { $exists: false }
            }
        ]
    }).toArray();
    // 2. Weekly checks: Position 11-30
    const weeklyKeywords = await keywords.find({
        isTracked: true,
        'lastRanking.position': {
            $gt: RANK_CHECK_CONFIG.DAILY_CHECK_THRESHOLD,
            $lte: RANK_CHECK_CONFIG.WEEKLY_CHECK_THRESHOLD
        },
        nextCheckDue: { $lte: now }
    }).toArray();
    // 3. Bi-weekly checks: Position 31+ or not ranking
    const biweeklyKeywords = await keywords.find({
        isTracked: true,
        $or: [
            // Position 31+
            {
                'lastRanking.position': { $gt: RANK_CHECK_CONFIG.WEEKLY_CHECK_THRESHOLD },
                nextCheckDue: { $lte: now }
            },
            // Not ranking at all
            {
                'lastRanking.position': null,
                lastChecked: { $exists: true },
                nextCheckDue: { $lte: now }
            }
        ]
    }).toArray();
    return [...dailyKeywords, ...weeklyKeywords, ...biweeklyKeywords];
}
/**
 * Check keywords in batches with delay between batches
 */
async function checkInBatches(keywords, batchSize) {
    const db = await getDatabase();
    const keywordsCollection = db.collection('keywords');
    // Initialize rank tracking service
    const repo = new DatabaseRepository(db);
    const rankService = new RankTrackingService(repo);
    for (let i = 0; i < keywords.length; i += batchSize) {
        const batch = keywords.slice(i, i + batchSize);
        console.log(`Checking batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(keywords.length / batchSize)}...`);
        await Promise.all(batch.map(async (keyword) => {
            try {
                // Get domain for this keyword
                const domain = await getDomainForKeyword(keyword);
                if (!domain) {
                    console.warn(`No domain found for keyword: ${keyword.keyword}`);
                    return;
                }
                // Check ALL pages from this domain that rank for keyword
                const allResults = await rankService.getAllDomainResults(domain, keyword.keyword);
                const previousPosition = keyword.lastRanking?.position || null;
                // Determine best position and cannibalization status
                const bestPosition = allResults.length > 0 ? allResults[0].position : null;
                const bestRankingUrl = allResults.length > 0 ? allResults[0].url : null;
                const hasCannibalization = allResults.length > 1;
                // Calculate cannibalization score (0-100)
                let cannibalizationScore = 0;
                if (hasCannibalization && bestPosition) {
                    const positions = allResults.map(r => r.position);
                    const avgPosition = positions.reduce((a, b) => a + b, 0) / positions.length;
                    // Score: How much worse is average position vs best position
                    // Higher score = worse cannibalization
                    cannibalizationScore = Math.round(100 * (1 - (bestPosition / avgPosition)));
                }
                // Update keyword with new data
                await keywordsCollection.updateOne({ _id: keyword._id }, {
                    $set: {
                        // Keep backward compatibility with lastRanking
                        lastRanking: {
                            position: bestPosition,
                            checkedAt: new Date(),
                            url: bestRankingUrl || undefined
                        },
                        // New cannibalization fields
                        bestPosition,
                        bestRankingUrl,
                        hasCannibalization,
                        cannibalizationScore,
                        targetPages: allResults.map(r => ({
                            url: r.url,
                            position: r.position,
                            title: r.title
                        })),
                        lastChecked: new Date(),
                        nextCheckDue: calculateNextCheck(bestPosition), // Use best position for tier
                        updatedAt: new Date()
                    }
                });
                // Log position changes
                if (previousPosition && bestPosition) {
                    const change = previousPosition - bestPosition;
                    if (change > 0) {
                        console.log(`📈 ${keyword.keyword}: ${previousPosition} → ${bestPosition} (+${change})`);
                    }
                    else if (change < 0) {
                        console.log(`📉 ${keyword.keyword}: ${previousPosition} → ${bestPosition} (${change})`);
                    }
                    // Log cannibalization warning
                    if (hasCannibalization) {
                        console.log(`   ⚠️ ${allResults.length} pages competing (score: ${cannibalizationScore})`);
                    }
                }
                else if (!previousPosition && bestPosition) {
                    console.log(`🆕 ${keyword.keyword}: Now ranking at position ${bestPosition}`);
                    if (hasCannibalization) {
                        console.log(`   ⚠️ ${allResults.length} pages competing (score: ${cannibalizationScore})`);
                    }
                }
                // Check for tier changes (use best position)
                await handleTierChange(keyword, previousPosition, bestPosition);
            }
            catch (error) {
                console.error(`Error checking keyword "${keyword.keyword}":`, error);
            }
        }));
        // Wait between batches to avoid rate limits
        if (i + batchSize < keywords.length) {
            console.log(`Waiting ${RANK_CHECK_CONFIG.BATCH_DELAY_MS / 1000}s before next batch...`);
            await sleep(RANK_CHECK_CONFIG.BATCH_DELAY_MS);
        }
    }
    // Close browser after all checks
    await rankService.closeBrowser();
}
/**
 * Calculate next check date based on position
 */
export function calculateNextCheck(position) {
    const now = new Date();
    if (!position || position > RANK_CHECK_CONFIG.WEEKLY_CHECK_THRESHOLD) {
        // Bi-weekly check for position 31+ or not ranking
        now.setDate(now.getDate() + RANK_CHECK_CONFIG.BIWEEKLY_INTERVAL);
    }
    else if (position > RANK_CHECK_CONFIG.DAILY_CHECK_THRESHOLD && position <= RANK_CHECK_CONFIG.WEEKLY_CHECK_THRESHOLD) {
        // Weekly check for position 11-30
        now.setDate(now.getDate() + RANK_CHECK_CONFIG.WEEKLY_INTERVAL);
    }
    else {
        // Daily check for top 10
        now.setDate(now.getDate() + RANK_CHECK_CONFIG.DAILY_INTERVAL);
    }
    return now;
}
/**
 * Handle keyword tier changes (promotion/demotion notifications)
 */
async function handleTierChange(keyword, oldPosition, newPosition) {
    if (!oldPosition || !newPosition)
        return;
    // Promotion to top 10
    if (oldPosition > RANK_CHECK_CONFIG.DAILY_CHECK_THRESHOLD && newPosition <= RANK_CHECK_CONFIG.DAILY_CHECK_THRESHOLD) {
        console.log(`🎉 PROMOTION: "${keyword.keyword}" moved to top 10! (${oldPosition} → ${newPosition})`);
        // TODO: Send notification
    }
    // Demotion from top 10
    if (oldPosition <= RANK_CHECK_CONFIG.DAILY_CHECK_THRESHOLD && newPosition > RANK_CHECK_CONFIG.DAILY_CHECK_THRESHOLD) {
        console.log(`⚠️ DEMOTION: "${keyword.keyword}" dropped from top 10 (${oldPosition} → ${newPosition})`);
        // TODO: Send notification
    }
    // Moved into weekly tier
    if (oldPosition > RANK_CHECK_CONFIG.WEEKLY_CHECK_THRESHOLD && newPosition <= RANK_CHECK_CONFIG.WEEKLY_CHECK_THRESHOLD && newPosition > RANK_CHECK_CONFIG.DAILY_CHECK_THRESHOLD) {
        console.log(`📊 "${keyword.keyword}" moved to weekly tier (${oldPosition} → ${newPosition})`);
    }
}
/**
 * Get domain for a keyword (helper function)
 */
async function getDomainForKeyword(keyword) {
    // In a real implementation, you'd join with domains collection
    // or store domain on keyword document
    // For now, return a placeholder
    const db = await getDatabase();
    const domains = db.collection('domains');
    // Find first active domain (in production, use proper relationship)
    const domain = await domains.findOne({ isActive: true });
    return domain?.domain || null;
}
/**
 * Check all keywords for a specific page immediately (user-triggered)
 */
export async function checkPageRankings(pageUrl) {
    console.log(`🚀 Bulk checking all keywords for page: ${pageUrl}`);
    const db = await getDatabase();
    const keywords = db.collection('keywords');
    // Get all keywords targeting this page
    const pageKeywords = await keywords.find({
        targetPageUrl: pageUrl,
        isTracked: true
    }).limit(RANK_CHECK_CONFIG.MAX_KEYWORDS_PER_PAGE_BULK_CHECK).toArray();
    if (pageKeywords.length === 0) {
        console.log(`No keywords found for page: ${pageUrl}`);
        return [];
    }
    console.log(`Found ${pageKeywords.length} keywords to check for this page`);
    // Get domain
    const domain = await getDomainForKeyword(pageKeywords[0]);
    if (!domain) {
        throw new Error('No domain found for keywords');
    }
    // Initialize rank tracking service
    const repo = new DatabaseRepository(db);
    const rankService = new RankTrackingService(repo);
    // Check all keywords (in small batches)
    const results = [];
    try {
        for (let i = 0; i < pageKeywords.length; i += RANK_CHECK_CONFIG.PAGE_BULK_CHECK_BATCH_SIZE) {
            const batch = pageKeywords.slice(i, i + RANK_CHECK_CONFIG.PAGE_BULK_CHECK_BATCH_SIZE);
            const batchResults = await Promise.all(batch.map(async (keyword) => {
                const position = await rankService.checkRank(domain, keyword.keyword);
                const previousPosition = keyword.lastRanking?.position || null;
                const change = previousPosition && position ? previousPosition - position : 0;
                // Update keyword
                await keywords.updateOne({ _id: keyword._id }, {
                    $set: {
                        lastRanking: { position, checkedAt: new Date() },
                        lastChecked: new Date(),
                        nextCheckDue: calculateNextCheck(position),
                        updatedAt: new Date()
                    }
                });
                return {
                    keyword: keyword.keyword,
                    position,
                    previousPosition,
                    change
                };
            }));
            results.push(...batchResults);
            // Small delay between batches
            if (i + RANK_CHECK_CONFIG.PAGE_BULK_CHECK_BATCH_SIZE < pageKeywords.length) {
                await sleep(5000); // 5 seconds
            }
        }
    }
    finally {
        // Close browser after all checks
        await rankService.closeBrowser();
    }
    console.log(`✅ Checked ${results.length} keywords for ${pageUrl}`);
    return results;
}
/**
 * Sleep utility
 */
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}
//# sourceMappingURL=position-based-rank-checker.js.map