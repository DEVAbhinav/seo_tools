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
  
  // Google Ads metrics
  googleMetrics: {
    avgMonthlySearches: number | null;
    competition: "UNKNOWN" | "LOW" | "MEDIUM" | "HIGH";
    competitionIndex: number | null;
    lowTopOfPageBidMicros: number | null;
    highTopOfPageBidMicros: number | null;
    lastUpdated: Date;
  };
  
  // Keyword difficulty data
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
  
  // Tracking metadata
  isTracked: boolean;
  priority: "low" | "medium" | "high";
  tags: string[];
  
  // Source tracking - where did we discover this keyword?
  source: "manual" | "gsc" | "competitor" | "suggestion" | "api";
  sourceMetadata?: {
    // If from GSC
    avgPosition?: number;
    clicks?: number;
    impressions?: number;
    ctr?: number;
    
    // If from competitor analysis
    competitorDomain?: string;
    
    // If from keyword suggestion
    seedKeyword?: string;
  };
  
  // Position-based rank checking (tiered system)
  lastRanking?: {
    position: number | null; // null = not in top 100
    checkedAt: Date;
    url?: string; // URL that is ranking
  };
  nextCheckDue?: Date; // When to check next (calculated based on position)
  lastChecked?: Date;
  
  // Page relationship for bulk checking
  targetPageUrl?: string; // Which page should rank for this keyword
  
  // Multi-page tracking and cannibalization detection
  bestPosition?: number | null; // Best position among all ranking pages
  bestRankingUrl?: string | null; // URL of best performing page
  hasCannibalization: boolean; // Multiple pages ranking for same keyword?
  cannibalizationScore: number; // Severity: 0-100 (0 = none, 100 = severe)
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
  domain: string; // e.g., "kashitaxi.in" - the domain we're tracking
  keywordId: ObjectId; // Reference to KeywordDocument
  keyword: string; // Denormalized for quick lookup
  
  // Ranking data
  date: Date; // The date this ranking was recorded
  position: number | null; // Our position (null if not in top 100)
  url: string | null; // The URL that is ranking
  previousPosition: number | null; // Position from previous check
  positionChange: number; // Calculated: position - previousPosition
  device: "desktop" | "mobile";
  
  // SERP snapshot
  competitors: Array<{
    position: number;
    url: string;
    domain: string;
    title: string;
  }>;
  
  serpFeatures: string[]; // Featured snippet, PAA, etc.
  
  // Metadata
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
  domain: string; // e.g., "kashitaxi.in"
  displayName: string; // e.g., "Kashi Taxi"
  
  // GSC integration
  gscPropertyUrl: string; // e.g., "sc-domain:kashitaxi.in"
  gscConnected: boolean;
  gscLastSync?: Date;
  
  // Auto-discovery settings
  autoDiscoverKeywords: boolean; // Auto-add keywords from GSC?
  discoveryRules: {
    minImpressions: number; // Only track keywords with X+ impressions
    minPosition: number; // Only track keywords ranking in top X (e.g., top 20)
    maxKeywords: number; // Limit total tracked keywords
    excludePatterns: string[]; // Regex patterns to exclude (e.g., brand names)
  };
  
  // Tracking schedule
  rankCheckFrequency: "daily" | "weekly" | "monthly";
  rankCheckTime: string; // e.g., "03:00" for 3 AM
  
  // Metadata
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
  
  // Dimensions
  query: string; // The search query
  page: string; // The landing page URL
  device: "DESKTOP" | "MOBILE" | "TABLET";
  country: string; // Country code (e.g., "ind", "usa")
  date: Date;
  
  // Metrics
  clicks: number;
  impressions: number;
  ctr: number; // Click-through rate
  position: number; // Average position
  
  // Metadata
  createdAt: Date;
}

/**
 * Backlink Document
 * Stores backlink data from Google Search Console
 */
export interface BacklinkDocument {
  _id?: ObjectId;
  
  // Link details
  sourceUrl: string; // The page linking to us
  sourceDomain: string; // Extracted domain
  targetUrl: string; // The page on our site being linked to
  anchorText: string | null;
  
  // Link status
  status: "active" | "lost";
  firstSeen: Date;
  lastSeen: Date;
  lostDate?: Date;
  
  // Metadata
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Page Audit Document
 * Stores on-page SEO analysis results
 */
export interface PageAuditDocument {
  _id?: ObjectId;
  
  // Page details
  url: string;
  title: string;
  metaDescription: string | null;
  
  // SEO analysis
  seoScore: number; // 0-100
  issues: Array<{
    severity: "error" | "warning" | "info";
    category: "title" | "meta" | "headings" | "content" | "links" | "images";
    message: string;
    recommendation: string;
  }>;
  
  // Content metrics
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
  
  // Technical metrics
  loadTime: number | null; // milliseconds
  mobileUsability: number | null; // 0-100
  
  // Timestamps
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
  
  // Lighthouse metrics
  lighthouse: {
    performance: number;
    accessibility: number;
    bestPractices: number;
    seo: number;
  } | null;
  
  // Core Web Vitals
  coreWebVitals: {
    lcp: number | null; // Largest Contentful Paint
    fid: number | null; // First Input Delay
    cls: number | null; // Cumulative Layout Shift
  } | null;
  
  // GSC metrics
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
  
  // Metadata
  createdAt: Date;
}

/**
 * Cron Job Log Document
 * Tracks cron job execution history
 */
export interface CronJobLogDocument {
  _id?: ObjectId;
  
  jobName: string; // e.g., "rank-tracker", "keyword-refresh", "backlink-monitor"
  status: "running" | "success" | "failed";
  
  startTime: Date;
  endTime?: Date;
  duration?: number; // milliseconds
  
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
  resourceId?: string; // Optional identifier (e.g., keyword, URL)
  
  lastRefresh: Date;
  nextRefresh?: Date;
  refreshIntervalDays: number; // How often to refresh (default: 7 days)
  
  updatedAt: Date;
}

// Type helpers for queried documents
export type KeywordDoc = WithId<KeywordDocument>;
export type RankingDoc = WithId<RankingDocument>;
export type GSCPerformanceDoc = WithId<GSCPerformanceDocument>;
export type BacklinkDoc = WithId<BacklinkDocument>;
export type PageAuditDoc = WithId<PageAuditDocument>;
export type SiteHealthDoc = WithId<SiteHealthDocument>;
export type CronJobLogDoc = WithId<CronJobLogDocument>;
