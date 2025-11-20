import cron from "node-cron";
import { getDatabase } from "../config/database.js";
import { DatabaseRepository } from "../models/repository.js";
import { KeywordService } from "../services/keyword.service.js";
import { GSCService } from "../services/gsc.service.js";
import { RankTrackingService } from "../services/rank-tracking.service.js";
/**
 * Daily GSC Keyword Discovery Job
 * Discovers new keywords from Google Search Console for all domains with auto-discovery enabled
 * Runs daily at 1:00 AM (before keyword refresh and rank tracking)
 */
export function scheduleGSCKeywordDiscoveryJob() {
    // Run every day at 1:00 AM
    cron.schedule("0 1 * * *", async () => {
        const jobName = "gsc-keyword-discovery";
        const startTime = new Date();
        console.log(`[${jobName}] Starting job at ${startTime.toISOString()}`);
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const gscService = new GSCService(repo);
        let recordsProcessed = 0;
        let recordsFailed = 0;
        let status = "success";
        let error;
        try {
            // Get all active domains with auto-discovery enabled
            const domains = await repo.domains
                .find({ isActive: true, autoDiscoverKeywords: true, gscConnected: true })
                .toArray();
            console.log(`[${jobName}] Found ${domains.length} domains with auto-discovery enabled`);
            for (const domain of domains) {
                try {
                    const addedCount = await gscService.discoverKeywordsForDomain(domain.domain);
                    recordsProcessed += addedCount;
                    console.log(`[${jobName}] Discovered ${addedCount} keywords for: ${domain.domain}`);
                }
                catch (err) {
                    recordsFailed++;
                    console.error(`[${jobName}] Failed to discover keywords for ${domain.domain}:`, err);
                }
            }
        }
        catch (err) {
            status = "failed";
            error = err instanceof Error ? err.message : "Unknown error";
            console.error(`[${jobName}] Job failed:`, err);
        }
        const endTime = new Date();
        const duration = endTime.getTime() - startTime.getTime();
        // Log job execution
        const jobLog = {
            jobName,
            status,
            startTime,
            endTime,
            duration,
            recordsProcessed,
            recordsFailed,
            error,
            createdAt: new Date()
        };
        await repo.cronJobLogs.insertOne(jobLog);
        console.log(`[${jobName}] Completed in ${duration}ms. Discovered: ${recordsProcessed}, Failed: ${recordsFailed}`);
    });
    console.log("GSC keyword discovery job scheduled (daily at 1:00 AM)");
}
/**
 * Daily Keyword Refresh Job
 * Refreshes Google Ads data for all tracked keywords
 * Runs daily at 2:00 AM
 */
export function scheduleKeywordRefreshJob() {
    // Run every day at 2:00 AM
    cron.schedule("0 2 * * *", async () => {
        const jobName = "keyword-refresh";
        const startTime = new Date();
        console.log(`[${jobName}] Starting job at ${startTime.toISOString()}`);
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const keywordService = new KeywordService(repo);
        let recordsProcessed = 0;
        let recordsFailed = 0;
        let status = "success";
        let error;
        try {
            // Get all tracked keywords
            const trackedKeywords = await keywordService.getTrackedKeywords();
            console.log(`[${jobName}] Found ${trackedKeywords.length} tracked keywords`);
            for (const keyword of trackedKeywords) {
                try {
                    await keywordService.refreshKeyword(keyword.keyword, keyword.geoTargetConstant, keyword.languageConstant);
                    recordsProcessed++;
                    console.log(`[${jobName}] Refreshed: ${keyword.keyword}`);
                }
                catch (err) {
                    recordsFailed++;
                    console.error(`[${jobName}] Failed to refresh ${keyword.keyword}:`, err);
                }
            }
        }
        catch (err) {
            status = "failed";
            error = err instanceof Error ? err.message : "Unknown error";
            console.error(`[${jobName}] Job failed:`, err);
        }
        const endTime = new Date();
        const duration = endTime.getTime() - startTime.getTime();
        // Log job execution
        const jobLog = {
            jobName,
            status,
            startTime,
            endTime,
            duration,
            recordsProcessed,
            recordsFailed,
            error,
            createdAt: new Date()
        };
        await repo.cronJobLogs.insertOne(jobLog);
        console.log(`[${jobName}] Completed in ${duration}ms. Processed: ${recordsProcessed}, Failed: ${recordsFailed}`);
    });
    console.log("Keyword refresh job scheduled (daily at 2:00 AM)");
}
/**
 * Daily Rank Tracking Job
 * Tracks keyword rankings for all active domains using Puppeteer
 * Runs daily at 3:00 AM
 *
 * This job:
 * 1. Gets all active domains
 * 2. For each domain, gets tracked keywords (discovered from GSC or manually added)
 * 3. Checks ranking positions using Puppeteer
 * 4. Stores ranking history
 */
export function scheduleRankTrackingJob() {
    // Run every day at 3:00 AM
    cron.schedule("0 3 * * *", async () => {
        const jobName = "rank-tracking";
        const startTime = new Date();
        console.log(`[${jobName}] Starting job at ${startTime.toISOString()}`);
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const rankTrackingService = new RankTrackingService(repo);
        let recordsProcessed = 0;
        let recordsFailed = 0;
        let status = "success";
        let error;
        try {
            // Get all active domains
            const domains = await repo.domains
                .find({ isActive: true })
                .toArray();
            console.log(`[${jobName}] Found ${domains.length} active domains`);
            for (const domain of domains) {
                try {
                    console.log(`[${jobName}] Tracking ranks for ${domain.domain}`);
                    const trackedCount = await rankTrackingService.trackDomainRanks(domain.domain);
                    recordsProcessed += trackedCount;
                }
                catch (err) {
                    recordsFailed++;
                    console.error(`[${jobName}] Failed to track ${domain.domain}:`, err);
                }
            }
        }
        catch (err) {
            status = "failed";
            error = err instanceof Error ? err.message : "Unknown error";
            console.error(`[${jobName}] Job failed:`, err);
        }
        const endTime = new Date();
        const duration = endTime.getTime() - startTime.getTime();
        // Log job execution
        const jobLog = {
            jobName,
            status,
            startTime,
            endTime,
            duration,
            recordsProcessed,
            recordsFailed,
            error,
            createdAt: new Date()
        };
        await repo.cronJobLogs.insertOne(jobLog);
        console.log(`[${jobName}] Completed in ${duration}ms. Tracked: ${recordsProcessed}, Failed: ${recordsFailed}`);
    });
    console.log("Rank tracking job scheduled (daily at 3:00 AM)");
}
/**
 * Weekly Backlink Monitor Job
 * Fetches backlink data from Google Search Console
 * Runs every Monday at 4:00 AM
 */
export function scheduleBacklinkMonitorJob() {
    // Run every Monday at 4:00 AM
    cron.schedule("0 4 * * 1", async () => {
        const jobName = "backlink-monitor";
        const startTime = new Date();
        console.log(`[${jobName}] Starting job at ${startTime.toISOString()}`);
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        let recordsProcessed = 0;
        let recordsFailed = 0;
        let status = "success";
        let error;
        try {
            // TODO: Implement backlink monitoring with GSC API
            // This will be implemented in a separate service (gsc.service.ts)
            console.log(`[${jobName}] Backlink monitoring implementation pending`);
        }
        catch (err) {
            status = "failed";
            error = err instanceof Error ? err.message : "Unknown error";
            console.error(`[${jobName}] Job failed:`, err);
        }
        const endTime = new Date();
        const duration = endTime.getTime() - startTime.getTime();
        // Log job execution
        const jobLog = {
            jobName,
            status,
            startTime,
            endTime,
            duration,
            recordsProcessed,
            recordsFailed,
            error,
            details: {
                note: "Backlink monitoring implementation pending"
            },
            createdAt: new Date()
        };
        await repo.cronJobLogs.insertOne(jobLog);
        console.log(`[${jobName}] Completed in ${duration}ms. Processed: ${recordsProcessed}, Failed: ${recordsFailed}`);
    });
    console.log("Backlink monitor job scheduled (every Monday at 4:00 AM)");
}
/**
 * Initialize all cron jobs
 */
export function initializeCronJobs() {
    console.log("Initializing cron jobs...");
    scheduleGSCKeywordDiscoveryJob(); // 1:00 AM - Discover new keywords from GSC
    scheduleKeywordRefreshJob(); // 2:00 AM - Refresh Google Ads data
    scheduleRankTrackingJob(); // 3:00 AM - Track rankings
    scheduleBacklinkMonitorJob(); // 4:00 AM Monday - Check backlinks
    console.log("All cron jobs initialized");
}
//# sourceMappingURL=jobs.js.map