/**
 * Daily GSC Keyword Discovery Job
 * Discovers new keywords from Google Search Console for all domains with auto-discovery enabled
 * Runs daily at 1:00 AM (before keyword refresh and rank tracking)
 */
export declare function scheduleGSCKeywordDiscoveryJob(): void;
/**
 * Daily Keyword Refresh Job
 * Refreshes Google Ads data for all tracked keywords
 * Runs daily at 2:00 AM
 */
export declare function scheduleKeywordRefreshJob(): void;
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
export declare function scheduleRankTrackingJob(): void;
/**
 * Weekly Backlink Monitor Job
 * Fetches backlink data from Google Search Console
 * Runs every Monday at 4:00 AM
 */
export declare function scheduleBacklinkMonitorJob(): void;
/**
 * Initialize all cron jobs
 */
export declare function initializeCronJobs(): void;
//# sourceMappingURL=jobs.d.ts.map