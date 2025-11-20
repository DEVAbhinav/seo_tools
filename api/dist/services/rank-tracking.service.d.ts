import type { DatabaseRepository } from "../models/repository.js";
import type { RankingDocument } from "../models/schemas.js";
export declare class RankTrackingService {
    private repo;
    private browser;
    constructor(repo: DatabaseRepository);
    /**
     * Check rank for a domain+keyword combination
     * Returns only the first (best) position
     */
    checkRank(domain: string, keyword: string, location?: string, language?: string): Promise<number | null>;
    /**
     * Get ALL pages from a domain that rank for a keyword (for cannibalization detection)
     */
    getAllDomainResults(domain: string, keyword: string, location?: string, language?: string): Promise<Array<{
        url: string;
        position: number;
        title: string;
    }>>;
    /**
     * Track ranks for all keywords of a domain
     */
    trackDomainRanks(domain: string): Promise<number>;
    /**
     * Get ranking history for a keyword
     */
    getRankingHistory(domain: string, keyword: string, days?: number): Promise<RankingDocument[]>;
    /**
     * Get current rankings for all keywords of a domain
     */
    getCurrentRankings(domain: string): Promise<RankingDocument[]>;
    /**
     * Get ranking statistics
     */
    getRankingStats(domain: string): Promise<{
        totalTracked: number;
        ranked: number;
        notRanked: number;
        top3: number;
        top10: number;
        top20: number;
        averagePosition: number;
        improved: number;
        declined: number;
    }>;
    /**
     * Build Google search URL with location and language
     */
    private buildSearchUrl;
    /**
     * Get country code from location name
     */
    private getCountryCode;
    /**
     * Get or create browser instance
     */
    private getBrowser;
    /**
     * Close browser
     */
    closeBrowser(): Promise<void>;
    /**
     * Sleep utility
     */
    private sleep;
}
//# sourceMappingURL=rank-tracking.service.d.ts.map