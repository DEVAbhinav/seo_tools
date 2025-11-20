import { google } from "googleapis";
/**
 * Google Search Console Service
 * Handles GSC API integration for keyword discovery and performance data
 */
export class GSCService {
    repo;
    constructor(repo) {
        this.repo = repo;
    }
    /**
     * Discover keywords from GSC for a domain
     * This is the PRIMARY method to find which keywords to track for rank monitoring
     */
    async discoverKeywordsForDomain(domain) {
        const domainConfig = await this.repo.domains.findOne({ domain, isActive: true });
        if (!domainConfig) {
            throw new Error(`Domain ${domain} not found or inactive`);
        }
        if (!domainConfig.gscConnected) {
            throw new Error(`GSC not connected for domain ${domain}`);
        }
        // Get GSC API client
        const searchConsole = await this.getGSCClient();
        // Fetch last 28 days of data
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - 28);
        const response = await searchConsole.searchanalytics.query({
            siteUrl: domainConfig.gscPropertyUrl,
            requestBody: {
                startDate: startDate.toISOString().split("T")[0],
                endDate: endDate.toISOString().split("T")[0],
                dimensions: ["query"],
                rowLimit: 25000, // Get all queries
                dataState: "final"
            }
        });
        const rows = response.data.rows ?? [];
        let addedCount = 0;
        for (const row of rows) {
            const query = row.keys?.[0];
            if (!query)
                continue;
            const impressions = row.impressions ?? 0;
            const position = row.position ?? 999;
            const clicks = row.clicks ?? 0;
            const ctr = row.ctr ?? 0;
            // Apply discovery rules
            const rules = domainConfig.discoveryRules;
            // Skip if below thresholds
            if (impressions < rules.minImpressions)
                continue;
            if (position > rules.minPosition)
                continue;
            // Skip if matches exclude patterns
            const shouldExclude = rules.excludePatterns.some((pattern) => {
                try {
                    const regex = new RegExp(pattern, "i");
                    return regex.test(query);
                }
                catch {
                    return false;
                }
            });
            if (shouldExclude)
                continue;
            // Check if keyword already exists
            const existing = await this.repo.keywords.findOne({
                keyword: query,
                geoTargetConstant: "geoTargetConstants/1023191", // Default India
                languageConstant: "languageConstants/1000" // Default English
            });
            if (existing) {
                // Update source metadata if it came from manual/api
                if (existing.source !== "gsc") {
                    await this.repo.keywords.updateOne({ _id: existing._id }, {
                        $set: {
                            source: "gsc",
                            "sourceMetadata.avgPosition": position,
                            "sourceMetadata.clicks": clicks,
                            "sourceMetadata.impressions": impressions,
                            "sourceMetadata.ctr": ctr,
                            isTracked: true,
                            updatedAt: new Date()
                        }
                    });
                }
                continue;
            }
            // Add new keyword from GSC
            const keywordDoc = {
                keyword: query,
                geoTargetConstant: "geoTargetConstants/1023191",
                languageConstant: "languageConstants/1000",
                googleMetrics: {
                    avgMonthlySearches: null, // Will be filled by keyword refresh job
                    competition: "UNKNOWN",
                    competitionIndex: null,
                    lowTopOfPageBidMicros: null,
                    highTopOfPageBidMicros: null,
                    lastUpdated: new Date(0) // Force refresh
                },
                difficulty: {
                    score: null,
                    serpFeatures: [],
                    lastUpdated: new Date(0)
                },
                isTracked: true, // Auto-track GSC keywords
                priority: this.calculatePriority(impressions, position, clicks),
                tags: ["gsc-auto-discovered"],
                source: "gsc",
                sourceMetadata: {
                    avgPosition: position,
                    clicks,
                    impressions,
                    ctr
                },
                hasCannibalization: false, // Default: no cannibalization detected yet
                cannibalizationScore: 0,
                targetPages: [],
                createdAt: new Date(),
                updatedAt: new Date()
            };
            await this.repo.keywords.insertOne(keywordDoc);
            addedCount++;
            console.log(`[GSC Discovery] Added keyword: ${query} (pos: ${position.toFixed(1)}, imp: ${impressions})`);
            // Respect max keywords limit
            const totalTracked = await this.repo.keywords.countDocuments({ isTracked: true });
            if (totalTracked >= rules.maxKeywords) {
                console.log(`[GSC Discovery] Reached max keywords limit (${rules.maxKeywords})`);
                break;
            }
        }
        // Update last sync time
        await this.repo.domains.updateOne({ domain }, { $set: { gscLastSync: new Date(), updatedAt: new Date() } });
        console.log(`[GSC Discovery] Added ${addedCount} new keywords for domain ${domain}`);
        return addedCount;
    }
    /**
     * Calculate keyword priority based on GSC metrics
     */
    calculatePriority(impressions, position, clicks) {
        // High: Good impressions, good position (top 5)
        if (impressions > 1000 && position <= 5)
            return "high";
        // High: Lots of clicks
        if (clicks > 50)
            return "high";
        // High: High impressions with room for improvement (position 6-20)
        if (impressions > 5000 && position > 5 && position <= 20)
            return "high";
        // Medium: Decent impressions, decent position
        if (impressions > 100 && position <= 20)
            return "medium";
        // Medium: High impressions but lower position (opportunity keywords)
        if (impressions > 1000 && position <= 50)
            return "medium";
        // Low: Everything else
        return "low";
    }
    /**
     * Get authenticated GSC API client
     */
    async getGSCClient() {
        const clientId = process.env.GSC_CLIENT_ID;
        const clientSecret = process.env.GSC_CLIENT_SECRET;
        const refreshToken = process.env.GSC_REFRESH_TOKEN;
        if (!clientId || !clientSecret || !refreshToken) {
            throw new Error("Missing GSC OAuth credentials");
        }
        const oauth2Client = new google.auth.OAuth2({
            clientId,
            clientSecret
        });
        oauth2Client.setCredentials({ refresh_token: refreshToken });
        return google.searchconsole({ version: "v1", auth: oauth2Client });
    }
    /**
     * Get all tracked keywords for a domain
     * This is what the rank tracker will use
     */
    async getTrackedKeywordsForDomain(domain) {
        // Keywords are domain-agnostic in storage, but we track them FOR a specific domain
        // So we just get all tracked keywords - the rank tracker will check if they rank for our domain
        return await this.repo.keywords
            .find({ isTracked: true })
            .sort({ priority: -1, "sourceMetadata.impressions": -1 })
            .toArray();
    }
}
//# sourceMappingURL=gsc.service.js.map