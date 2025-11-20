import puppeteer from "puppeteer";
export class RankTrackingService {
    repo;
    browser = null;
    constructor(repo) {
        this.repo = repo;
    }
    /**
     * Check rank for a domain+keyword combination
     * Returns only the first (best) position
     */
    async checkRank(domain, keyword, location = "United States", language = "en") {
        const allResults = await this.getAllDomainResults(domain, keyword, location, language);
        return allResults.length > 0 ? allResults[0].position : null;
    }
    /**
     * Get ALL pages from a domain that rank for a keyword (for cannibalization detection)
     */
    async getAllDomainResults(domain, keyword, location = "United States", language = "en") {
        try {
            const browser = await this.getBrowser();
            const page = await browser.newPage();
            // Set user agent and viewport
            await page.setUserAgent("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36");
            await page.setViewport({ width: 1920, height: 1080 });
            // Construct Google search URL with location parameter
            const searchUrl = this.buildSearchUrl(keyword, location, language);
            console.log(`[Rank Check] Checking rank for "${keyword}" - ${domain}`);
            // Navigate to search results
            await page.goto(searchUrl, { waitUntil: "networkidle2", timeout: 30000 });
            // Wait for results to load
            await page.waitForSelector("#search", { timeout: 10000 });
            // Normalize target domain
            const normalizedDomain = domain.toLowerCase().replace(/^www\./, "");
            // Extract ALL organic search results from this domain
            const results = await page.evaluate((targetDomain) => {
                const allResults = [];
                // Google search result selectors
                const resultElements = document.querySelectorAll("#search .g");
                let position = 1;
                resultElements.forEach((el) => {
                    const linkElement = el.querySelector("a[href]");
                    const titleElement = el.querySelector("h3");
                    if (linkElement && linkElement.getAttribute("href")) {
                        const href = linkElement.getAttribute("href") || "";
                        const title = titleElement?.textContent || "";
                        // Skip ads and non-organic results
                        if (!href.includes("google.com") && !href.includes("/aclk?")) {
                            try {
                                const url = new URL(href);
                                const resultDomain = url.hostname.toLowerCase().replace(/^www\./, "");
                                // Check if this is our target domain
                                if (resultDomain === targetDomain || resultDomain.endsWith(`.${targetDomain}`)) {
                                    allResults.push({
                                        url: href,
                                        position,
                                        title
                                    });
                                }
                                position++;
                            }
                            catch (e) {
                                // Invalid URL, skip
                            }
                        }
                    }
                });
                return allResults;
            }, normalizedDomain);
            await page.close();
            if (results.length === 0) {
                console.log(`[Rank Check] ${domain} not found in top 100 results`);
            }
            else if (results.length === 1) {
                console.log(`[Rank Check] Found ${domain} at position ${results[0].position}`);
            }
            else {
                console.log(`[Rank Check] ⚠️ CANNIBALIZATION: ${domain} has ${results.length} pages ranking for "${keyword}"`);
                results.forEach(r => console.log(`  - Position ${r.position}: ${r.url}`));
            }
            return results;
        }
        catch (error) {
            console.error(`[Rank Check] Error checking rank for ${keyword}:`, error);
            throw error;
        }
    }
    /**
     * Track ranks for all keywords of a domain
     */
    async trackDomainRanks(domain) {
        try {
            console.log(`[Rank Tracking] Starting rank tracking for ${domain}`);
            // Get domain config
            const domainDoc = await this.repo.domains.findOne({ domain, isActive: true });
            if (!domainDoc) {
                console.log(`[Rank Tracking] Domain ${domain} not found or inactive`);
                return 0;
            }
            // Get tracked keywords
            const keywords = await this.repo.keywords
                .find({ isTracked: true })
                .toArray();
            if (keywords.length === 0) {
                console.log(`[Rank Tracking] No tracked keywords found for ${domain}`);
                return 0;
            }
            console.log(`[Rank Tracking] Found ${keywords.length} keywords to track`);
            let trackedCount = 0;
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            for (const keywordDoc of keywords) {
                try {
                    // Check if already tracked today
                    const existingRanking = await this.repo.rankings.findOne({
                        domain,
                        keyword: keywordDoc.keyword,
                        date: today
                    });
                    if (existingRanking) {
                        console.log(`[Rank Tracking] Already tracked ${keywordDoc.keyword} today`);
                        continue;
                    }
                    // Check current rank
                    const position = await this.checkRank(domain, keywordDoc.keyword, "United States", // Default location
                    "en" // Default language
                    );
                    // Get previous ranking for comparison
                    const previousRanking = await this.repo.rankings
                        .find({ domain, keyword: keywordDoc.keyword })
                        .sort({ date: -1 })
                        .limit(1)
                        .toArray();
                    const previousPosition = previousRanking[0]?.position ?? null;
                    let positionChange = 0;
                    if (position !== null && previousPosition !== null) {
                        // Negative change = improved rank (lower number)
                        positionChange = previousPosition - position;
                    }
                    // Save ranking
                    const rankingDoc = {
                        domain,
                        keywordId: keywordDoc._id,
                        keyword: keywordDoc.keyword,
                        position,
                        positionChange,
                        previousPosition,
                        date: today,
                        url: null, // Could extract from SERP
                        device: "desktop",
                        competitors: [],
                        serpFeatures: [],
                        geoLocation: "United States",
                        language: "en",
                        createdAt: new Date()
                    };
                    await this.repo.rankings.insertOne(rankingDoc);
                    trackedCount++;
                    console.log(`[Rank Tracking] ${keywordDoc.keyword}: ${position ? `#${position}` : "Not ranked"} ` +
                        `(${positionChange > 0 ? `+${positionChange}` : positionChange === 0 ? "No change" : positionChange})`);
                    // Rate limiting: wait between requests
                    await this.sleep(3000 + Math.random() * 2000); // 3-5 seconds
                }
                catch (error) {
                    console.error(`[Rank Tracking] Error tracking ${keywordDoc.keyword}:`, error);
                    // Continue with next keyword
                }
            }
            console.log(`[Rank Tracking] Completed: tracked ${trackedCount}/${keywords.length} keywords`);
            return trackedCount;
        }
        catch (error) {
            console.error(`[Rank Tracking] Error tracking domain ${domain}:`, error);
            throw error;
        }
        finally {
            await this.closeBrowser();
        }
    }
    /**
     * Get ranking history for a keyword
     */
    async getRankingHistory(domain, keyword, days = 30) {
        const startDate = new Date();
        startDate.setDate(startDate.getDate() - days);
        startDate.setHours(0, 0, 0, 0);
        const rankings = await this.repo.rankings
            .find({
            domain,
            keyword,
            date: { $gte: startDate }
        })
            .sort({ date: 1 })
            .toArray();
        return rankings;
    }
    /**
     * Get current rankings for all keywords of a domain
     */
    async getCurrentRankings(domain) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const rankings = await this.repo.rankings
            .find({
            domain,
            date: today
        })
            .sort({ position: 1 }) // Best ranks first
            .toArray();
        return rankings;
    }
    /**
     * Get ranking statistics
     */
    async getRankingStats(domain) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const rankings = await this.repo.rankings
            .find({
            domain,
            date: today
        })
            .toArray();
        const ranked = rankings.filter(r => r.position !== null);
        const notRanked = rankings.filter(r => r.position === null);
        const positions = ranked.map(r => r.position);
        const averagePosition = positions.length > 0
            ? positions.reduce((sum, pos) => sum + pos, 0) / positions.length
            : 0;
        return {
            totalTracked: rankings.length,
            ranked: ranked.length,
            notRanked: notRanked.length,
            top3: ranked.filter(r => r.position <= 3).length,
            top10: ranked.filter(r => r.position <= 10).length,
            top20: ranked.filter(r => r.position <= 20).length,
            averagePosition: Math.round(averagePosition * 10) / 10,
            improved: rankings.filter(r => r.positionChange > 0).length,
            declined: rankings.filter(r => r.positionChange < 0).length
        };
    }
    /**
     * Build Google search URL with location and language
     */
    buildSearchUrl(keyword, location, language) {
        const params = new URLSearchParams({
            q: keyword,
            hl: language,
            gl: this.getCountryCode(location),
            num: "100" // Request 100 results
        });
        return `https://www.google.com/search?${params.toString()}`;
    }
    /**
     * Get country code from location name
     */
    getCountryCode(location) {
        const locationMap = {
            "United States": "us",
            "United Kingdom": "uk",
            "Canada": "ca",
            "Australia": "au",
            "India": "in",
            "Germany": "de",
            "France": "fr",
            "Spain": "es",
            "Italy": "it",
            "Brazil": "br",
            "Mexico": "mx",
            "Japan": "jp",
            "China": "cn",
            "South Korea": "kr"
        };
        return locationMap[location] ?? "us";
    }
    /**
     * Get or create browser instance
     */
    async getBrowser() {
        if (!this.browser || !this.browser.isConnected()) {
            this.browser = await puppeteer.launch({
                headless: true,
                args: [
                    "--no-sandbox",
                    "--disable-setuid-sandbox",
                    "--disable-dev-shm-usage",
                    "--disable-accelerated-2d-canvas",
                    "--disable-gpu",
                    "--window-size=1920,1080"
                ]
            });
        }
        return this.browser;
    }
    /**
     * Close browser
     */
    async closeBrowser() {
        if (this.browser) {
            await this.browser.close();
            this.browser = null;
        }
    }
    /**
     * Sleep utility
     */
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
//# sourceMappingURL=rank-tracking.service.js.map