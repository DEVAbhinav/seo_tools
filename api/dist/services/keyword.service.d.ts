import type { ObjectId } from "mongodb";
import { DatabaseRepository } from "../models/repository.js";
import type { KeywordDoc } from "../models/schemas.js";
import type { KeywordIdeaResult } from "../types/keyword.js";
interface KeywordSearchParams {
    seedKeyword: string;
    geoTargetConstant: string;
    languageConstant: string;
    maxResults: number;
    includeSerpAnalysis: boolean;
}
/**
 * Keyword Service with database caching
 * Checks DB first, fetches from API only if data is stale (>1 week)
 */
export declare class KeywordService {
    private repo;
    constructor(repo: DatabaseRepository);
    /**
     * Get keyword ideas with automatic cache management
     * Returns cached data if fresh, otherwise fetches from Google Ads API
     */
    getKeywordIdeas(params: KeywordSearchParams): Promise<KeywordIdeaResult[]>;
    /**
     * Get a single keyword by ID
     */
    getKeywordById(keywordId: string | ObjectId): Promise<KeywordDoc | null>;
    /**
     * Get all tracked keywords
     */
    getTrackedKeywords(): Promise<KeywordDoc[]>;
    /**
     * Force refresh keyword data from Google Ads API
     */
    refreshKeyword(keyword: string, geoTargetConstant: string, languageConstant: string): Promise<KeywordIdeaResult | null>;
    /**
     * Mark a keyword as tracked for daily rank monitoring
     */
    setKeywordTracking(keywordId: string | ObjectId, isTracked: boolean, priority?: "low" | "medium" | "high"): Promise<void>;
    /**
     * Private: Enrich keyword results with difficulty scores
     */
    private enrichWithDifficulty;
    /**
     * Private: Save or update keywords in database
     */
    private saveKeywordsToDatabase;
    /**
     * Private: Map database document to API result format
     */
    private mapDocumentToResult;
}
export {};
//# sourceMappingURL=keyword.service.d.ts.map