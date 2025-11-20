import type { ObjectId, WithId } from "mongodb";
/**
 * Keyword Document
 * Stores keyword metadata, Google metrics, and difficulty scores
 */
export interface KeywordDocument {
    _id?: ObjectId;
    keyword: string;
    geoTargetConstant: string;
    languageConstant: string;
    googleMetrics: {
        avgMonthlySearches: number | null;
        competition: "UNKNOWN" | "LOW" | "MEDIUM" | "HIGH";
        competitionIndex: number | null;
        lowTopOfPageBidMicros: number | null;
        highTopOfPageBidMicros: number | null;
        lastUpdated: Date;
    };
    difficulty: {
        score: number | null;
        serpFeatures: string[];
        breakdown?: {
            domainAuthority: number;
            backlinks: number;
            content: number;
            serp: number;
        };
        notes?: string;
        lastUpdated: Date;
    };
    isTracked: boolean;
    priority: "low" | "medium" | "high";
    tags: string[];
    source: "manual" | "gsc" | "competitor" | "suggestion" | "api";
    sourceMetadata?: {
        avgPosition?: number;
        clicks?: number;
        impressions?: number;
        ctr?: number;
        competitorDomain?: string;
        seedKeyword?: string;
    };
    lastRanking?: {
        position: number | null;
        checkedAt: Date;
        url?: string;
    };
    nextCheckDue?: Date;
    lastChecked?: Date;
    targetPageUrl?: string;
    bestPosition?: number | null;
    bestRankingUrl?: string | null;
    hasCannibalization: boolean;
    cannibalizationScore: number;
    targetPages: Array<{
        url: string;
        position: number;
        title?: string;
    }>;
    createdAt: Date;
    updatedAt: Date;
}
/**
 * Ranking Document
 * Stores daily keyword ranking positions
 */
export interface RankingDocument {
    _id?: ObjectId;
    domain: string;
    keywordId: ObjectId;
    keyword: string;
    date: Date;
    position: number | null;
    url: string | null;
    previousPosition: number | null;
    positionChange: number;
    device: "desktop" | "mobile";
    competitors: Array<{
        position: number;
        url: string;
        domain: string;
        title: string;
    }>;
    serpFeatures: string[];
    geoLocation: string;
    language: string;
    createdAt: Date;
}
/**
 * Domain Configuration Document
 * Defines which domains we're tracking and how
 */
export interface DomainDocument {
    _id?: ObjectId;
    domain: string;
    displayName: string;
    gscPropertyUrl: string;
    gscConnected: boolean;
    gscLastSync?: Date;
    autoDiscoverKeywords: boolean;
    discoveryRules: {
        minImpressions: number;
        minPosition: number;
        maxKeywords: number;
        excludePatterns: string[];
    };
    rankCheckFrequency: "daily" | "weekly" | "monthly";
    rankCheckTime: string;
    isActive: boolean;
    createdAt: Date;
    updatedAt: Date;
}
/**
 * GSC Performance Document
 * Stores Google Search Console performance data
 */
export interface GSCPerformanceDocument {
    _id?: ObjectId;
    query: string;
    page: string;
    device: "DESKTOP" | "MOBILE" | "TABLET";
    country: string;
    date: Date;
    clicks: number;
    impressions: number;
    ctr: number;
    position: number;
    createdAt: Date;
}
/**
 * Backlink Document
 * Stores backlink data from Google Search Console
 */
export interface BacklinkDocument {
    _id?: ObjectId;
    sourceUrl: string;
    sourceDomain: string;
    targetUrl: string;
    anchorText: string | null;
    status: "active" | "lost";
    firstSeen: Date;
    lastSeen: Date;
    lostDate?: Date;
    createdAt: Date;
    updatedAt: Date;
}
/**
 * Page Audit Document
 * Stores on-page SEO analysis results
 */
export interface PageAuditDocument {
    _id?: ObjectId;
    url: string;
    title: string;
    metaDescription: string | null;
    seoScore: number;
    issues: Array<{
        severity: "error" | "warning" | "info";
        category: "title" | "meta" | "headings" | "content" | "links" | "images";
        message: string;
        recommendation: string;
    }>;
    wordCount: number;
    headings: {
        h1: number;
        h2: number;
        h3: number;
    };
    internalLinks: number;
    externalLinks: number;
    images: number;
    imagesWithAlt: number;
    loadTime: number | null;
    mobileUsability: number | null;
    lastAudited: Date;
    createdAt: Date;
}
/**
 * Site Health Document
 * Stores overall site health metrics (Lighthouse, GSC)
 */
export interface SiteHealthDocument {
    _id?: ObjectId;
    date: Date;
    lighthouse: {
        performance: number;
        accessibility: number;
        bestPractices: number;
        seo: number;
    } | null;
    coreWebVitals: {
        lcp: number | null;
        fid: number | null;
        cls: number | null;
    } | null;
    indexation: {
        totalPages: number;
        indexedPages: number;
        errors: number;
        warnings: number;
    } | null;
    mobileUsability: {
        totalIssues: number;
        errors: number;
        warnings: number;
    } | null;
    createdAt: Date;
}
/**
 * Cron Job Log Document
 * Tracks cron job execution history
 */
export interface CronJobLogDocument {
    _id?: ObjectId;
    jobName: string;
    status: "running" | "success" | "failed";
    startTime: Date;
    endTime?: Date;
    duration?: number;
    recordsProcessed?: number;
    recordsFailed?: number;
    error?: string;
    details?: Record<string, unknown>;
    createdAt: Date;
}
/**
 * Data Refresh Metadata
 * Tracks when data was last refreshed for cache invalidation
 */
export interface DataRefreshMetadata {
    _id?: ObjectId;
    dataType: "keyword" | "ranking" | "gsc" | "backlink" | "audit" | "health";
    resourceId?: string;
    lastRefresh: Date;
    nextRefresh?: Date;
    refreshIntervalDays: number;
    updatedAt: Date;
}
export type KeywordDoc = WithId<KeywordDocument>;
export type RankingDoc = WithId<RankingDocument>;
export type GSCPerformanceDoc = WithId<GSCPerformanceDocument>;
export type BacklinkDoc = WithId<BacklinkDocument>;
export type PageAuditDoc = WithId<PageAuditDocument>;
export type SiteHealthDoc = WithId<SiteHealthDocument>;
export type CronJobLogDoc = WithId<CronJobLogDocument>;
//# sourceMappingURL=schemas.d.ts.map