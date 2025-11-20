import { google } from "googleapis";
import type { KeywordIdeaResult } from "../types/keyword";

// Primary Ads API version to try first; will gracefully downgrade if 404 is returned.
const GOOGLE_ADS_API_PREFERRED_VERSION = "v19"; // keep this updated as Google releases new versions
const GOOGLE_ADS_FALLBACK_VERSIONS = ["v18", "v17", "v16"]; // older versions we attempt if newer returns 404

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
  const headers = getGoogleAdsHeaders();
  const token = await getAccessToken();
  const rawCustomerId = process.env.GOOGLE_ADS_CUSTOMER_ID;
  const customerId = rawCustomerId?.replace(/-/g, "");
  if (!customerId) {
    throw new Error("Missing GOOGLE_ADS_CUSTOMER_ID environment variable");
  }

  const attemptVersions = [GOOGLE_ADS_API_PREFERRED_VERSION, ...GOOGLE_ADS_FALLBACK_VERSIONS];
  let lastError: Error | null = null;
  let data: { results?: GoogleAdsKeywordIdea[] } | null = null;

  for (const version of attemptVersions) {
    const endpoint = `https://googleads.googleapis.com/${version}/customers/${customerId}:generateKeywordIdeas`;
    try {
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
          keywordSeed: { keywords: [seedKeyword] },
          geoTargetConstants,
          language: languageConstant,
          includeAdultKeywords: false
        })
      });

      if (response.status === 404) {
        // Try next (older) version silently, but remember last HTML/text to surface if all fail
        const txt = await response.text();
        lastError = new Error(`Version ${version} returned 404 (path not found). Body snippet: ${txt.slice(0,200)}...`);
        continue;
      }

      if (!response.ok) {
        const raw = await response.text();
        // The Google Ads REST sometimes returns JSON error; attempt parse
        let parsed: any = null;
        try { parsed = JSON.parse(raw); } catch (_) { /* ignore */ }
        const details = parsed?.error?.message || raw;
        if (response.status === 403) {
          throw new Error(`Google Ads API permission error (version ${version}): ${details}\nChecklist:\n - Developer token approved?\n - OAuth user has access to customer ${customerId}?\n - If using MCC, set GOOGLE_ADS_LOGIN_CUSTOMER_ID to manager account ID\n - Scope includes https://www.googleapis.com/auth/adwords`);
        }
        throw new Error(`Google Ads API error (version ${version}): ${response.status} ${response.statusText} - ${details}`);
      }

      // Success: attempt JSON parse (guard against HTML)
      const bodyText = await response.text();
      try {
        data = JSON.parse(bodyText) as { results?: GoogleAdsKeywordIdea[] };
      } catch (e) {
        throw new Error(`Unexpected non-JSON response from Google Ads API (version ${version}). First 120 chars: ${bodyText.slice(0,120)}...`);
      }
      // Break loop on success
      break;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      // For non-404 errors, stop immediately (these are not version-related)
      if (!(lastError.message.includes("404"))) {
        break;
      }
    }
  }

  if (!data) {
    throw new Error(
      `All attempted Google Ads API versions failed. Tried: ${attemptVersions.join(", ")}\nLast error: ${lastError?.message}`
    );
  }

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
    } satisfies KeywordIdeaResult;
  });
}

function getGoogleAdsHeaders(): {
  developerToken: string;
  loginCustomerId?: string;
} {
  const developerToken = process.env.GOOGLE_ADS_DEVELOPER_TOKEN;
  if (!developerToken) {
    throw new Error("Missing GOOGLE_ADS_DEVELOPER_TOKEN environment variable");
  }

  const loginCustomerId = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID;

  return { developerToken, loginCustomerId };
}

async function getAccessToken(): Promise<string> {
  const clientId = process.env.GOOGLE_ADS_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_ADS_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_ADS_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) {
    throw new Error(
      "Missing Google Ads OAuth environment variables (GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET, GOOGLE_ADS_REFRESH_TOKEN). Run `npm run googleads:auth` to generate a refresh token and then set GOOGLE_ADS_REFRESH_TOKEN in your .env file."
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
