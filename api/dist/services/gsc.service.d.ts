import type { DatabaseRepository } from "../models/repository.js";
import type { KeywordDocument } from "../models/schemas.js";
/**
 * Google Search Console Service
 * Handles GSC API integration for keyword discovery and performance data
 */
export declare class GSCService {
    private repo;
    constructor(repo: DatabaseRepository);
    /**
     * Discover keywords from GSC for a domain
     * This is the PRIMARY method to find which keywords to track for rank monitoring
     */
    discoverKeywordsForDomain(domain: string): Promise<number>;
    /**
     * Calculate keyword priority based on GSC metrics
     */
    private calculatePriority;
    /**
     * Get authenticated GSC API client
     */
    private getGSCClient;
    /**
     * Get all tracked keywords for a domain
     * This is what the rank tracker will use
     */
    getTrackedKeywordsForDomain(domain: string): Promise<KeywordDocument[]>;
}
//# sourceMappingURL=gsc.service.d.ts.map