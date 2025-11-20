import type { Db, Collection } from "mongodb";
import type {
  KeywordDocument,
  RankingDocument,
  DomainDocument,
  GSCPerformanceDocument,
  BacklinkDocument,
  PageAuditDocument,
  SiteHealthDocument,
  CronJobLogDocument,
  DataRefreshMetadata
} from "./schemas.js";

/**
 * Repository class for database operations
 * Provides type-safe access to MongoDB collections
 */
export class DatabaseRepository {
  private db: Db;

  constructor(db: Db) {
    this.db = db;
  }

  // Collection getters with proper typing
  get keywords(): Collection<KeywordDocument> {
    return this.db.collection<KeywordDocument>("keywords");
  }

  get rankings(): Collection<RankingDocument> {
    return this.db.collection<RankingDocument>("rankings");
  }

  get domains(): Collection<DomainDocument> {
    return this.db.collection<DomainDocument>("domains");
  }

  get gscPerformance(): Collection<GSCPerformanceDocument> {
    return this.db.collection<GSCPerformanceDocument>("gsc_performance");
  }

  get backlinks(): Collection<BacklinkDocument> {
    return this.db.collection<BacklinkDocument>("backlinks");
  }

  get pageAudits(): Collection<PageAuditDocument> {
    return this.db.collection<PageAuditDocument>("page_audits");
  }

  get siteHealth(): Collection<SiteHealthDocument> {
    return this.db.collection<SiteHealthDocument>("site_health");
  }

  get cronJobLogs(): Collection<CronJobLogDocument> {
    return this.db.collection<CronJobLogDocument>("cron_job_logs");
  }

  get dataRefreshMetadata(): Collection<DataRefreshMetadata> {
    return this.db.collection<DataRefreshMetadata>("data_refresh_metadata");
  }

  /**
   * Create database indexes for optimal query performance
   */
  async createIndexes(): Promise<void> {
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
