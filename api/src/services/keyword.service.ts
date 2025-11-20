import type { ObjectId } from "mongodb";
import { DatabaseRepository } from "../models/repository.js";
import type { KeywordDocument, KeywordDoc } from "../models/schemas.js";
import { generateKeywordIdeas as fetchFromGoogleAds } from "./google-ads.service.js";
import { calculateKeywordDifficulty } from "./keyword-difficulty.service.js";
import type { KeywordIdeaResult } from "../types/keyword.js";

const ONE_WEEK_MS = 7 * 24 * 60 * 60 * 1000;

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
export class KeywordService {
  private repo: DatabaseRepository;

  constructor(repo: DatabaseRepository) {
    this.repo = repo;
  }

  /**
   * Get keyword ideas with automatic cache management
   * Returns cached data if fresh, otherwise fetches from Google Ads API
   */
  async getKeywordIdeas(params: KeywordSearchParams): Promise<KeywordIdeaResult[]> {
    const {
      seedKeyword,
      geoTargetConstant,
      languageConstant,
      maxResults,
      includeSerpAnalysis
    } = params;

    // Step 1: Check DB for existing keyword data
    const cachedKeyword = await this.repo.keywords.findOne({
      keyword: seedKeyword,
      geoTargetConstant,
      languageConstant
    });

    const now = Date.now();
    const isStale = !cachedKeyword ||
      !cachedKeyword.googleMetrics.lastUpdated ||
      (now - cachedKeyword.googleMetrics.lastUpdated.getTime()) > ONE_WEEK_MS;

    // Step 2: If stale or not found, fetch from Google Ads API
    if (isStale) {
      console.log(`Fetching fresh data for keyword: ${seedKeyword}`);
      const freshData = await fetchFromGoogleAds({
        seedKeyword,
        geoTargetConstants: [geoTargetConstant],
        languageConstant,
        maxResults
      });

      // Step 3: Enrich with difficulty scores if requested
      const enrichedData = includeSerpAnalysis
        ? await this.enrichWithDifficulty(freshData)
        : freshData;

      // Step 4: Save all keywords to database
      await this.saveKeywordsToDatabase(enrichedData, geoTargetConstant, languageConstant);

      return enrichedData;
    }

    // Step 5: Return cached data if fresh
    console.log(`Using cached data for keyword: ${seedKeyword}`);

    // Fetch related keywords from database
    const relatedKeywords = await this.repo.keywords
      .find({
        geoTargetConstant,
        languageConstant,
        keyword: { $regex: new RegExp(seedKeyword.split(" ").join("|"), "i") }
      })
      .limit(maxResults)
      .toArray();

    return relatedKeywords.map((doc) => this.mapDocumentToResult(doc));
  }

  /**
   * Get a single keyword by ID
   */
  async getKeywordById(keywordId: string | ObjectId): Promise<KeywordDoc | null> {
    const { ObjectId } = await import("mongodb");
    const id = typeof keywordId === "string" ? new ObjectId(keywordId) : keywordId;
    return await this.repo.keywords.findOne({ _id: id });
  }

  /**
   * Get all tracked keywords
   */
  async getTrackedKeywords(): Promise<KeywordDoc[]> {
    return await this.repo.keywords
      .find({ isTracked: true })
      .sort({ priority: -1, keyword: 1 })
      .toArray();
  }

  /**
   * Force refresh keyword data from Google Ads API
   */
  async refreshKeyword(
    keyword: string,
    geoTargetConstant: string,
    languageConstant: string
  ): Promise<KeywordIdeaResult | null> {
    const freshData = await fetchFromGoogleAds({
      seedKeyword: keyword,
      geoTargetConstants: [geoTargetConstant],
      languageConstant,
      maxResults: 1
    });

    if (freshData.length === 0) {
      return null;
    }

    const result = freshData[0];
    
    // Enrich with difficulty
    const difficulty = await calculateKeywordDifficulty(result.keyword);
    result.difficulty = {
      score: difficulty.score,
      serpFeatures: difficulty.serpFeatures,
      breakdown: difficulty.breakdown,
      notes: difficulty.notes
    };

    // Save to database
    await this.saveKeywordsToDatabase([result], geoTargetConstant, languageConstant);

    return result;
  }

  /**
   * Mark a keyword as tracked for daily rank monitoring
   */
  async setKeywordTracking(
    keywordId: string | ObjectId,
    isTracked: boolean,
    priority?: "low" | "medium" | "high"
  ): Promise<void> {
    const { ObjectId } = await import("mongodb");
    const id = typeof keywordId === "string" ? new ObjectId(keywordId) : keywordId;

    const updateFields: Partial<KeywordDocument> = {
      isTracked,
      updatedAt: new Date()
    };

    if (priority) {
      updateFields.priority = priority;
    }

    await this.repo.keywords.updateOne({ _id: id }, { $set: updateFields });
  }

  /**
   * Private: Enrich keyword results with difficulty scores
   */
  private async enrichWithDifficulty(
    results: KeywordIdeaResult[]
  ): Promise<KeywordIdeaResult[]> {
    const analysisLimit = Number.parseInt(process.env.KEYWORD_DIFFICULTY_MAX_RESULTS ?? "6", 10);

    const enriched = await Promise.all(
      results.map(async (result, index) => {
        if (index >= analysisLimit) {
          return {
            ...result,
            difficulty: {
              ...result.difficulty,
              notes: "SERP analysis limit reached"
            }
          };
        }

        const difficulty = await calculateKeywordDifficulty(result.keyword);
        return {
          ...result,
          difficulty: {
            score: difficulty.score,
            serpFeatures: difficulty.serpFeatures,
            breakdown: difficulty.breakdown,
            notes: difficulty.notes
          }
        };
      })
    );

    return enriched;
  }

  /**
   * Private: Save or update keywords in database
   */
  private async saveKeywordsToDatabase(
    results: KeywordIdeaResult[],
    geoTargetConstant: string,
    languageConstant: string
  ): Promise<void> {
    const now = new Date();

    for (const result of results) {
      const keywordDoc: Partial<KeywordDocument> = {
        keyword: result.keyword,
        googleMetrics: {
          ...result.googleMetrics,
          lastUpdated: now
        },
        difficulty: {
          ...result.difficulty,
          lastUpdated: now
        },
        geoTargetConstant,
        languageConstant,
        updatedAt: now
      };

      // Upsert: update if exists, insert if new
      await this.repo.keywords.updateOne(
        {
          keyword: result.keyword,
          geoTargetConstant,
          languageConstant
        },
        {
          $set: keywordDoc,
          $setOnInsert: {
            isTracked: false,
            priority: "medium",
            createdAt: now
          }
        },
        { upsert: true }
      );
    }

    console.log(`Saved ${results.length} keywords to database`);
  }

  /**
   * Private: Map database document to API result format
   */
  private mapDocumentToResult(doc: KeywordDoc): KeywordIdeaResult {
    return {
      keyword: doc.keyword,
      googleMetrics: {
        avgMonthlySearches: doc.googleMetrics.avgMonthlySearches,
        competition: doc.googleMetrics.competition,
        competitionIndex: doc.googleMetrics.competitionIndex,
        lowTopOfPageBidMicros: doc.googleMetrics.lowTopOfPageBidMicros,
        highTopOfPageBidMicros: doc.googleMetrics.highTopOfPageBidMicros
      },
      difficulty: {
        score: doc.difficulty.score,
        serpFeatures: doc.difficulty.serpFeatures,
        breakdown: doc.difficulty.breakdown,
        notes: doc.difficulty.notes
      }
    };
  }
}
