import express from "express";
import { getDatabase } from "../config/database.js";
import { DatabaseRepository } from "../models/repository.js";
import { GSCService } from "../services/gsc.service.js";
const router = express.Router();
/**
 * GET /api/domains
 * List all configured domains
 */
router.get("/", async (req, res) => {
    try {
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const domains = await repo.domains.find({}).toArray();
        res.json({ domains });
    }
    catch (error) {
        console.error("List domains error:", error);
        res.status(500).json({
            message: error instanceof Error ? error.message : "Failed to list domains"
        });
    }
});
/**
 * POST /api/domains
 * Create a new domain configuration
 */
router.post("/", async (req, res) => {
    try {
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const { domain, displayName, gscPropertyUrl, autoDiscoverKeywords = true, discoveryRules = {
            minImpressions: 10,
            minPosition: 50,
            maxKeywords: 500,
            excludePatterns: []
        }, rankCheckFrequency = "daily" } = req.body;
        if (!domain || !displayName || !gscPropertyUrl) {
            return res.status(400).json({
                message: "Missing required fields: domain, displayName, gscPropertyUrl"
            });
        }
        // Check if domain already exists
        const existing = await repo.domains.findOne({ domain });
        if (existing) {
            return res.status(409).json({
                message: `Domain ${domain} already exists`
            });
        }
        const domainDoc = {
            domain,
            displayName,
            gscPropertyUrl,
            gscConnected: true, // Assume connected if providing property URL
            autoDiscoverKeywords,
            discoveryRules,
            rankCheckFrequency,
            rankCheckTime: "03:00",
            isActive: true,
            createdAt: new Date(),
            updatedAt: new Date()
        };
        const result = await repo.domains.insertOne(domainDoc);
        res.status(201).json({
            message: "Domain created successfully",
            domainId: result.insertedId,
            domain: domainDoc
        });
    }
    catch (error) {
        console.error("Create domain error:", error);
        res.status(500).json({
            message: error instanceof Error ? error.message : "Failed to create domain"
        });
    }
});
/**
 * POST /api/domains/:domain/discover-keywords
 * Manually trigger GSC keyword discovery for a domain
 */
router.post("/:domain/discover-keywords", async (req, res) => {
    try {
        const { domain } = req.params;
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const gscService = new GSCService(repo);
        console.log(`[Manual Discovery] Starting keyword discovery for ${domain}`);
        const addedCount = await gscService.discoverKeywordsForDomain(domain);
        res.json({
            message: `Successfully discovered ${addedCount} keywords`,
            domain,
            keywordsAdded: addedCount
        });
    }
    catch (error) {
        console.error("Discover keywords error:", error);
        res.status(500).json({
            message: error instanceof Error ? error.message : "Failed to discover keywords"
        });
    }
});
/**
 * GET /api/domains/:domain/keywords
 * Get all tracked keywords for a domain
 */
router.get("/:domain/keywords", async (req, res) => {
    try {
        const { domain } = req.params;
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        // Verify domain exists
        const domainDoc = await repo.domains.findOne({ domain });
        if (!domainDoc) {
            return res.status(404).json({
                message: `Domain ${domain} not found`
            });
        }
        // Get tracked keywords
        const keywords = await repo.keywords
            .find({ isTracked: true })
            .sort({ priority: -1, "sourceMetadata.impressions": -1 })
            .toArray();
        res.json({
            domain,
            totalKeywords: keywords.length,
            keywords
        });
    }
    catch (error) {
        console.error("Get keywords error:", error);
        res.status(500).json({
            message: error instanceof Error ? error.message : "Failed to get keywords"
        });
    }
});
/**
 * PATCH /api/domains/:domain
 * Update domain configuration
 */
router.patch("/:domain", async (req, res) => {
    try {
        const { domain } = req.params;
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const updates = req.body;
        updates.updatedAt = new Date();
        const result = await repo.domains.updateOne({ domain }, { $set: updates });
        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: `Domain ${domain} not found`
            });
        }
        res.json({
            message: "Domain updated successfully",
            domain
        });
    }
    catch (error) {
        console.error("Update domain error:", error);
        res.status(500).json({
            message: error instanceof Error ? error.message : "Failed to update domain"
        });
    }
});
export default router;
//# sourceMappingURL=domains.js.map