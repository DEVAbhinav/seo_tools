import { NextResponse } from "next/server";
import { z } from "zod";
import { generateKeywordIdeas } from "../../../lib/googleAds";
import { calculateKeywordDifficulty } from "../../../lib/keywordDifficulty";
import type { KeywordIdeaResult } from "../../../types/keyword";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const requestSchema = z.object({
  seedKeyword: z.string().trim().min(2),
  geoTargetConstant: z.string().default("geoTargetConstants/1023191"),
  languageConstant: z.string().default("languageConstants/1000"),
  maxResults: z.number().int().positive().max(25).default(10),
  includeSerpAnalysis: z.boolean().default(true)
});

export async function POST(request: Request): Promise<NextResponse> {
  try {
    const payload = await request.json().catch(() => {
      throw new Error("Invalid JSON payload");
    });

    const parsed = requestSchema.parse({
      ...payload,
      maxResults: Number(payload?.maxResults ?? 10),
      includeSerpAnalysis: payload?.includeSerpAnalysis !== false
    });

    const keywordIdeas = await generateKeywordIdeas({
      seedKeyword: parsed.seedKeyword,
      geoTargetConstants: [parsed.geoTargetConstant],
      languageConstant: parsed.languageConstant,
      maxResults: parsed.maxResults
    });

    const enrichedResults = parsed.includeSerpAnalysis
      ? await enrichWithDifficulty(keywordIdeas)
      : keywordIdeas;

    const responseBody = {
      seedKeyword: parsed.seedKeyword,
      generatedAt: new Date().toISOString(),
      results: enrichedResults,
      meta: {
        languageConstant: parsed.languageConstant,
        geoTargetConstants: [parsed.geoTargetConstant],
        maxResults: parsed.maxResults,
        includeSerpAnalysis: parsed.includeSerpAnalysis
      }
    } satisfies {
      seedKeyword: string;
      generatedAt: string;
      results: KeywordIdeaResult[];
      meta: Record<string, unknown>;
    };

    return NextResponse.json(responseBody);
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      {
        message: error instanceof Error ? error.message : "Keyword research failed"
      },
      { status: 400 }
    );
  }
}

async function enrichWithDifficulty(results: KeywordIdeaResult[]): Promise<KeywordIdeaResult[]> {
  const analysisLimit = Number.parseInt(process.env.KEYWORD_DIFFICULTY_MAX_RESULTS ?? "6", 10);

  const withDifficulty = await Promise.all(
    results.map(async (result, index) => {
      if (index >= analysisLimit) {
        return {
          ...result,
          difficulty: {
            ...result.difficulty,
            notes: "SERP analysis limit reached"
          }
        } satisfies KeywordIdeaResult;
      }

      const difficulty = await calculateKeywordDifficulty(result.keyword);
      return {
        ...result,
        difficulty: {
          ...result.difficulty,
          score: difficulty.score,
          serpFeatures: difficulty.serpFeatures,
          breakdown: difficulty.breakdown,
          notes: difficulty.notes
        }
      } satisfies KeywordIdeaResult;
    })
  );

  return withDifficulty;
}
