import express from "express";
import { getDatabase } from "../config/database.js";
import { DatabaseRepository } from "../models/repository.js";
import { RankTrackingService } from "../services/rank-tracking.service.js";
import { checkPageRankings } from "../cron/position-based-rank-checker.js";
const router = express.Router();
/**
 * GET /api/rankings/:domain
 * Get current rankings for a domain (returns keywords with cannibalization data)
 */
router.get("/:domain", async (req, res) => {
    try {
        const { domain } = req.params;
        const db = getDatabase();
        const keywords = db.collection("keywords");
        // Get all tracked keywords for this domain
        // Note: In real implementation, you'd filter by domain through a join or domain field
        // For now, assuming all tracked keywords are for the requested domain
        const keywordData = await keywords
            .find({ isTracked: true })
            .sort({ "lastRanking.position": 1 }) // Best positions first
            .toArray();
        // Transform to match frontend Ranking interface
        const rankings = keywordData.map((kw) => ({
            keyword: kw.keyword,
            position: kw.lastRanking?.position || null,
            positionChange: 0, // TODO: Calculate from history
            previousPosition: null, // TODO: Get from ranking history
            date: kw.lastRanking?.checkedAt || new Date(),
            url: kw.lastRanking?.url || null,
            lastRanking: kw.lastRanking,
            nextCheckDue: kw.nextCheckDue,
            lastChecked: kw.lastChecked,
            // Cannibalization data
            hasCannibalization: kw.hasCannibalization || false,
            cannibalizationScore: kw.cannibalizationScore || 0,
            targetPages: kw.targetPages || []
        }));
        // Calculate stats from keyword data
        const ranked = rankings.filter((r) => r.position !== null);
        const notRanked = rankings.filter((r) => r.position === null);
        const positions = ranked.map((r) => r.position);
        const averagePosition = positions.length > 0
            ? positions.reduce((sum, pos) => sum + pos, 0) / positions.length
            : 0;
        const stats = {
            totalTracked: rankings.length,
            ranked: ranked.length,
            notRanked: notRanked.length,
            top3: ranked.filter((r) => r.position <= 3).length,
            top10: ranked.filter((r) => r.position <= 10).length,
            top20: ranked.filter((r) => r.position <= 20).length,
            averagePosition: Math.round(averagePosition * 10) / 10,
            improved: 0, // TODO: Calculate from history
            declined: 0, // TODO: Calculate from history
            // New cannibalization stats
            withCannibalization: rankings.filter((r) => r.hasCannibalization).length
        };
        res.json({
            domain,
            stats,
            rankings
        });
    }
    catch (error) {
        console.error("Get rankings error:", error);
        res.status(500).json({
            message: error instanceof Error ? error.message : "Failed to get rankings"
        });
    }
});
/**
 * GET /api/rankings/:domain/history/:keyword
 * Get ranking history for a specific keyword
 */
router.get("/:domain/history/:keyword", async (req, res) => {
    try {
        const { domain, keyword } = req.params;
        const days = parseInt(req.query.days) || 30;
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const rankTrackingService = new RankTrackingService(repo);
        const history = await rankTrackingService.getRankingHistory(domain, keyword, days);
        res.json({
            domain,
            keyword,
            days,
            history
        });
    }
    catch (error) {
        console.error("Get ranking history error:", error);
        res.status(500).json({
            message: error instanceof Error ? error.message : "Failed to get ranking history"
        });
    }
});
/**
 * POST /api/rankings/:domain/check
 * Manually trigger rank check for a domain
 */
router.post("/:domain/check", async (req, res) => {
    try {
        const { domain } = req.params;
        const { keyword } = req.body;
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const rankTrackingService = new RankTrackingService(repo);
        if (keyword) {
            // Check single keyword
            const position = await rankTrackingService.checkRank(domain, keyword);
            res.json({
                domain,
                keyword,
                position
            });
        }
        else {
            // Check all tracked keywords for domain
            const trackedCount = await rankTrackingService.trackDomainRanks(domain);
            res.json({
                domain,
                message: `Successfully tracked ${trackedCount} keywords`,
                keywordsTracked: trackedCount
            });
        }
    }
    catch (error) {
        console.error("Manual rank check error:", error);
        res.status(500).json({
            message: error instanceof Error ? error.message : "Failed to check rankings"
        });
    }
});
/**
 * POST /api/rankings/check-page
 * Check all keywords for a specific page (bulk check)
 */
router.post("/check-page", async (req, res) => {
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
    }
    catch (error) {
        console.error('Error checking page rankings:', error);
        res.status(500).json({
            error: error instanceof Error ? error.message : 'Failed to check page rankings'
        });
    }
});
export default router;
//# sourceMappingURL=rankings.js.map