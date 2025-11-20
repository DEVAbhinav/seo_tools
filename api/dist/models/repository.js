/**
 * Repository class for database operations
 * Provides type-safe access to MongoDB collections
 */
export class DatabaseRepository {
    db;
    constructor(db) {
        this.db = db;
    }
    // Collection getters with proper typing
    get keywords() {
        return this.db.collection("keywords");
    }
    get rankings() {
        return this.db.collection("rankings");
    }
    get domains() {
        return this.db.collection("domains");
    }
    get gscPerformance() {
        return this.db.collection("gsc_performance");
    }
    get backlinks() {
        return this.db.collection("backlinks");
    }
    get pageAudits() {
        return this.db.collection("page_audits");
    }
    get siteHealth() {
        return this.db.collection("site_health");
    }
    get cronJobLogs() {
        return this.db.collection("cron_job_logs");
    }
    get dataRefreshMetadata() {
        return this.db.collection("data_refresh_metadata");
    }
    /**
     * Create database indexes for optimal query performance
     */
    async createIndexes() {
        // Keywords indexes
        await this.keywords.createIndex({ keyword: 1, geoTargetConstant: 1, languageConstant: 1 }, { unique: true });
        await this.keywords.createIndex({ isTracked: 1 });
        await this.keywords.createIndex({ source: 1 });
        await this.keywords.createIndex({ priority: 1 });
        await this.keywords.createIndex({ "googleMetrics.lastUpdated": 1 });
        await this.keywords.createIndex({ "difficulty.lastUpdated": 1 });
        // Rankings indexes
        await this.rankings.createIndex({ domain: 1, keyword: 1, date: -1, device: 1 });
        await this.rankings.createIndex({ keywordId: 1, date: -1, device: 1 });
        await this.rankings.createIndex({ domain: 1, date: -1 });
        await this.rankings.createIndex({ keyword: 1, date: -1 });
        await this.rankings.createIndex({ date: -1 });
        // Domains indexes
        await this.domains.createIndex({ domain: 1 }, { unique: true });
        await this.domains.createIndex({ isActive: 1 });
        await this.domains.createIndex({ gscConnected: 1 });
        // GSC Performance indexes
        await this.gscPerformance.createIndex({ query: 1, date: -1 });
        await this.gscPerformance.createIndex({ page: 1, date: -1 });
        await this.gscPerformance.createIndex({ date: -1 });
        // Backlinks indexes
        await this.backlinks.createIndex({ sourceDomain: 1 });
        await this.backlinks.createIndex({ targetUrl: 1 });
        await this.backlinks.createIndex({ status: 1 });
        await this.backlinks.createIndex({ lastSeen: -1 });
        // Page Audits indexes
        await this.pageAudits.createIndex({ url: 1 }, { unique: true });
        await this.pageAudits.createIndex({ lastAudited: -1 });
        // Site Health indexes
        await this.siteHealth.createIndex({ date: -1 });
        // Cron Job Logs indexes
        await this.cronJobLogs.createIndex({ jobName: 1, startTime: -1 });
        await this.cronJobLogs.createIndex({ status: 1, startTime: -1 });
        // Data Refresh Metadata indexes
        await this.dataRefreshMetadata.createIndex({ dataType: 1, resourceId: 1 }, { unique: true, sparse: true });
        await this.dataRefreshMetadata.createIndex({ lastRefresh: -1 });
        console.log("Database indexes created successfully");
    }
}
//# sourceMappingURL=repository.js.map