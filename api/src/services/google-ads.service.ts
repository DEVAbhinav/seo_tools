import { google } from "googleapis";
import type { KeywordIdeaResult } from "../types/keyword.js";

const GOOGLE_ADS_API_VERSION = "v16";

interface GenerateKeywordIdeasParams {
  seedKeyword: string;
  geoTargetConstants: string[];
  languageConstant: string;
  maxResults: number;
}

interface GoogleAdsKeywordIdea {
  text?: string;
  keywordIdeaMetrics?: {
    avgMonthlySearches?: number;
    competition?: string;
    competitionIndex?: number;
    lowTopOfPageBidMicros?: number;
    highTopOfPageBidMicros?: number;
  };
}

export async function generateKeywordIdeas({
  seedKeyword,
  geoTargetConstants,
  languageConstant,
  maxResults
}: GenerateKeywordIdeasParams): Promise<KeywordIdeaResult[]> {
  // Mock mode if token is missing or explicitly enabled
  if (process.env.MOCK_GOOGLE_ADS === "true") {
    console.log("Using MOCK Google Ads data (MOCK_GOOGLE_ADS=true)");
    return generateMockKeywordIdeas(seedKeyword, maxResults);
  }

  const headers = getGoogleAdsHeaders();
  const token = await getAccessToken();

  const endpoint = `https://googleads.googleapis.com/${GOOGLE_ADS_API_VERSION}/customers/${process.env.GOOGLE_ADS_CUSTOMER_ID}:generateKeywordIdeas`;

  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "developer-token": headers.developerToken,
      ...(headers.loginCustomerId ? { "login-customer-id": headers.loginCustomerId } : {})
    },
    body: JSON.stringify({
      keywordPlanNetwork: "GOOGLE_SEARCH",
      keywordSeed: {
        keywords: [seedKeyword]
      },
      geoTargetConstants,
      language: languageConstant,
      urlSeed: undefined,
      includeAdultKeywords: false
    })
  });

  if (!response.ok) {
    const errorBody = await response.text();
    throw new Error(
      `Google Ads API error: ${response.status} ${response.statusText} - ${errorBody}`
    );
  }

  const data = (await response.json()) as { results?: GoogleAdsKeywordIdea[] };

  if (!data.results || data.results.length === 0) {
    return [];
  }

  return data.results.slice(0, maxResults).map((result) => {
    const metrics = result.keywordIdeaMetrics ?? {};

    return {
      keyword: result.text ?? seedKeyword,
      googleMetrics: {
        avgMonthlySearches: metrics.avgMonthlySearches ?? null,
        competition: (metrics.competition ?? "UNKNOWN") as KeywordIdeaResult["googleMetrics"]["competition"],
        competitionIndex: metrics.competitionIndex ?? null,
        lowTopOfPageBidMicros: metrics.lowTopOfPageBidMicros ?? null,
        highTopOfPageBidMicros: metrics.highTopOfPageBidMicros ?? null
      },
      difficulty: {
        score: null,
        breakdown: undefined,
        serpFeatures: [],
        notes: undefined
      }
    };
  });
}

function getGoogleAdsHeaders(): {
  developerToken: string;
  loginCustomerId?: string;
} {
  const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
  if (!developerToken) {
    // Should not happen due to check in generateKeywordIdeas, but for safety
    throw new Error("Missing GOOGLE_ADS_DEVELOPER_TOKEN environment variable");
  }

  const loginCustomerId = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID;

  return { developerToken, loginCustomerId };
}

function generateMockKeywordIdeas(seedKeyword: string, maxResults: number): KeywordIdeaResult[] {
  return Array.from({ length: maxResults }).map((_, i) => ({
    keyword: i === 0 ? seedKeyword : `${seedKeyword} ${i + 1}`,
    googleMetrics: {
      avgMonthlySearches: 1000 * (maxResults - i),
      competition: "MEDIUM",
      competitionIndex: 50,
      lowTopOfPageBidMicros: 1000000,
      highTopOfPageBidMicros: 5000000
    },
    difficulty: {
      score: null,
      breakdown: undefined,
      serpFeatures: [],
      notes: "Mock data"
    }
  }));
}

async function getAccessToken(): Promise<string> {
  const clientId = process.env.GOOGLE_ADS_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_ADS_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_ADS_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Missing Google Ads OAuth environment variables (GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET, GOOGLE_ADS_REFRESH_TOKEN)"
    );
  }

  const oauth2Client = new google.auth.OAuth2({
    clientId,
    clientSecret
  });

  oauth2Client.setCredentials({ refresh_token: refreshToken });

  const { token } = await oauth2Client.getAccessToken();

  if (!token) {
    throw new Error("Failed to obtain Google Ads API access token");
  }

  return token;
}
