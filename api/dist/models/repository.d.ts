import type { Db, Collection } from "mongodb";
import type { KeywordDocument, RankingDocument, DomainDocument, GSCPerformanceDocument, BacklinkDocument, PageAuditDocument, SiteHealthDocument, CronJobLogDocument, DataRefreshMetadata } from "./schemas.js";
/**
 * Repository class for database operations
 * Provides type-safe access to MongoDB collections
 */
export declare class DatabaseRepository {
    private db;
    constructor(db: Db);
    get keywords(): Collection<KeywordDocument>;
    get rankings(): Collection<RankingDocument>;
    get domains(): Collection<DomainDocument>;
    get gscPerformance(): Collection<GSCPerformanceDocument>;
    get backlinks(): Collection<BacklinkDocument>;
    get pageAudits(): Collection<PageAuditDocument>;
    get siteHealth(): Collection<SiteHealthDocument>;
    get cronJobLogs(): Collection<CronJobLogDocument>;
    get dataRefreshMetadata(): Collection<DataRefreshMetadata>;
    /**
     * Create database indexes for optimal query performance
     */
    createIndexes(): Promise<void>;
}
//# sourceMappingURL=repository.d.ts.map