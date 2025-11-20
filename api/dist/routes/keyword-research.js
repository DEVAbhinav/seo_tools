import express from "express";
import { z } from "zod";
import { getDatabase } from "../config/database.js";
import { DatabaseRepository } from "../models/repository.js";
import { KeywordService } from "../services/keyword.service.js";
const router = express.Router();
const requestSchema = z.object({
    seedKeyword: z.string().trim().min(2),
    geoTargetConstant: z.string().default("geoTargetConstants/1023191"),
    languageConstant: z.string().default("languageConstants/1000"),
    maxResults: z.number().int().positive().max(25).default(10),
    includeSerpAnalysis: z.boolean().default(true)
});
router.post("/", async (req, res) => {
    try {
        const parsed = requestSchema.parse({
            ...req.body,
            maxResults: Number(req.body?.maxResults ?? 10),
            includeSerpAnalysis: req.body?.includeSerpAnalysis !== false
        });
        // Initialize database repository and service
        const db = getDatabase();
        const repo = new DatabaseRepository(db);
        const keywordService = new KeywordService(repo);
        // Get keyword ideas (with automatic caching)
        const results = await keywordService.getKeywordIdeas({
            seedKeyword: parsed.seedKeyword,
            geoTargetConstant: parsed.geoTargetConstant,
            languageConstant: parsed.languageConstant,
            maxResults: parsed.maxResults,
            includeSerpAnalysis: parsed.includeSerpAnalysis
        });
        const responseBody = {
            seedKeyword: parsed.seedKeyword,
            generatedAt: new Date().toISOString(),
            results,
            meta: {
                languageConstant: parsed.languageConstant,
                geoTargetConstants: [parsed.geoTargetConstant],
                maxResults: parsed.maxResults,
                includeSerpAnalysis: parsed.includeSerpAnalysis,
                cached: results.length > 0 // Indicate if data came from cache
            }
        };
        res.json(responseBody);
    }
    catch (error) {
        console.error("Keyword research error:", error);
        if (error instanceof z.ZodError) {
            return res.status(400).json({
                message: "Invalid request parameters",
                errors: error.errors
            });
        }
        res.status(500).json({
            message: error instanceof Error ? error.message : "Keyword research failed"
        });
    }
});
export default router;
//# sourceMappingURL=keyword-research.js.map