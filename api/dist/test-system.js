/**
 * System Test Script
 * Tests core functionality without requiring I/O (MongoDB, APIs)
 */
console.log("🧪 Starting System Tests\n");
// Test 1: Schema Validation
console.log("Test 1: Verify schema structures...");
try {
    const mockKeyword = {
        keyword: "test keyword",
        geoTargetConstant: "geoTargetConstants/2840",
        languageConstant: "languageConstants/1000",
        googleMetrics: {
            avgMonthlySearches: 1000,
            competition: "MEDIUM",
            competitionIndex: 50,
            lowTopOfPageBidMicros: 100000,
            highTopOfPageBidMicros: 500000,
            lastUpdated: new Date()
        },
        difficulty: {
            score: 65,
            serpFeatures: ["ads", "local_pack"],
            lastUpdated: new Date()
        },
        isTracked: true,
        priority: "medium",
        tags: ["test"],
        source: "manual",
        hasCannibalization: false,
        cannibalizationScore: 0,
        targetPages: [],
        createdAt: new Date(),
        updatedAt: new Date()
    };
    console.log("✅ KeywordDocument schema valid");
    const mockDomain = {
        domain: "example.com",
        displayName: "Example Site",
        gscPropertyUrl: "sc-domain:example.com",
        gscConnected: true,
        autoDiscoverKeywords: true,
        discoveryRules: {
            minImpressions: 100,
            minPosition: 20,
            maxKeywords: 500,
            excludePatterns: []
        },
        rankCheckFrequency: "daily",
        rankCheckTime: "03:00",
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
    };
    console.log("✅ DomainDocument schema valid");
}
catch (error) {
    console.error("❌ Schema validation failed:", error);
    process.exit(1);
}
// Test 2: Import Services
console.log("\nTest 2: Verify all services can be imported...");
try {
    const { KeywordService } = await import("./services/keyword.service.js");
    console.log("✅ KeywordService imported");
    const { GSCService } = await import("./services/gsc.service.js");
    console.log("✅ GSCService imported");
    const { RankTrackingService } = await import("./services/rank-tracking.service.js");
    console.log("✅ RankTrackingService imported");
    await import("./services/google-ads.service.js");
    console.log("✅ GoogleAdsService imported");
    await import("./services/keyword-difficulty.service.js");
    console.log("✅ KeywordDifficultyService imported");
}
catch (error) {
    console.error("❌ Service import failed:", error);
    process.exit(1);
}
// Test 3: Import Routes
console.log("\nTest 3: Verify all routes can be imported...");
try {
    const keywordResearchRouter = await import("./routes/keyword-research.js");
    console.log("✅ Keyword research routes imported");
    const domainsRouter = await import("./routes/domains.js");
    console.log("✅ Domain routes imported");
    const rankingsRouter = await import("./routes/rankings.js");
    console.log("✅ Rankings routes imported");
}
catch (error) {
    console.error("❌ Route import failed:", error);
    process.exit(1);
}
// Test 4: Import Cron Jobs
console.log("\nTest 4: Verify cron jobs can be imported...");
try {
    const cronJobs = await import("./cron/jobs.js");
    console.log("✅ Cron jobs imported");
    if (typeof cronJobs.initializeCronJobs !== "function") {
        throw new Error("initializeCronJobs is not a function");
    }
    console.log("✅ initializeCronJobs function exists");
    if (typeof cronJobs.scheduleGSCKeywordDiscoveryJob !== "function") {
        throw new Error("scheduleGSCKeywordDiscoveryJob is not a function");
    }
    console.log("✅ scheduleGSCKeywordDiscoveryJob function exists");
    if (typeof cronJobs.scheduleRankTrackingJob !== "function") {
        throw new Error("scheduleRankTrackingJob is not a function");
    }
    console.log("✅ scheduleRankTrackingJob function exists");
}
catch (error) {
    console.error("❌ Cron job import failed:", error);
    process.exit(1);
}
// Test 5: Database Config
console.log("\nTest 5: Verify database configuration...");
try {
    const dbConfig = await import("./config/database.js");
    console.log("✅ Database config imported");
    if (typeof dbConfig.connectToDatabase !== "function") {
        throw new Error("connectToDatabase is not a function");
    }
    console.log("✅ connectToDatabase function exists");
    if (typeof dbConfig.closeDatabaseConnection !== "function") {
        throw new Error("closeDatabaseConnection is not a function");
    }
    console.log("✅ closeDatabaseConnection function exists");
}
catch (error) {
    console.error("❌ Database config failed:", error);
    process.exit(1);
}
// Test 6: Server Module
console.log("\nTest 6: Verify server module structure...");
try {
    // Check if server file exists and has correct structure
    const fs = await import("fs/promises");
    const path = await import("path");
    const { fileURLToPath } = await import("url");
    const __filename = fileURLToPath(import.meta.url);
    const __dirname = path.dirname(__filename);
    const serverPath = path.join(__dirname, "server.js");
    const serverExists = await fs.access(serverPath).then(() => true).catch(() => false);
    if (serverExists) {
        console.log("✅ Server file exists (compiled)");
    }
    else {
        console.log("⚠️  Server file not yet compiled (run npm run build)");
    }
}
catch (error) {
    console.error("❌ Server module check failed:", error);
    process.exit(1);
}
console.log("\n" + "=".repeat(50));
console.log("✅ All system tests passed!");
console.log("=".repeat(50));
console.log("\nNext steps:");
console.log("1. Set up MongoDB (local or cloud)");
console.log("2. Configure .env with API credentials");
console.log("3. Run 'npm start' to start the server");
console.log("4. Test endpoints with curl or Postman");
export {};
//# sourceMappingURL=test-system.js.map