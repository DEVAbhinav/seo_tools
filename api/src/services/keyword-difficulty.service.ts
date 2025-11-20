import * as cheerio from "cheerio";
import puppeteer, { type Browser } from "puppeteer";

interface OrganicResult {
  title: string;
  url: string;
  snippet: string;
  wordCount: number;
}

interface SerpFeatureSnapshot {
  featuredSnippet: boolean;
  peopleAlsoAsk: boolean;
  topStories: boolean;
  localPack: boolean;
  videoCarousel: boolean;
  shoppingResults: boolean;
}

interface KeywordDifficultyInternalResult {
  score: number;
  serpFeatures: string[];
  breakdown: {
    domainAuthority: number;
    backlinks: number;
    content: number;
    serp: number;
  };
  notes?: string;
}

const PUPPETEER_LAUNCH_ARGS = [
  "--no-sandbox",
  "--disable-setuid-sandbox",
  "--disable-dev-shm-usage",
  "--disable-gpu",
  "--no-zygote"
];

const HIGH_AUTHORITY_DOMAINS = new Set([
  "wikipedia.org",
  "britannica.com",
  "investopedia.com",
  "webmd.com",
  "nytimes.com",
  "theguardian.com",
  "forbes.com",
  "linkedin.com",
  "facebook.com",
  "youtube.com",
  "gov",
  "edu"
]);

const TIMEOUT_MS = Number.parseInt(process.env.SERP_FETCH_TIMEOUT_MS ?? "45000", 10);
const CONTENT_FETCH_TIMEOUT_MS = 8000;

export async function calculateKeywordDifficulty(keyword: string): Promise<KeywordDifficultyInternalResult> {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });
    await page.setUserAgent(
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36"
    );

    const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(keyword)}&num=10&hl=en&gl=us`;

    await page.goto(searchUrl, {
      waitUntil: "domcontentloaded",
      timeout: TIMEOUT_MS
    });

    await page.waitForSelector("#search", { timeout: TIMEOUT_MS / 2 }).catch(() => undefined);

    // @ts-ignore - page.evaluate runs in browser context where document is available
    const serpFeatures = (await page.evaluate(() => {
      const hasFeaturedSnippet = Boolean(document.querySelector("div[data-attrid='wa:/description']"));
      const hasPeopleAlsoAsk = Boolean(document.querySelector("div[jsname='Cpkphb']"));
      const hasTopStories = Boolean(document.querySelector("g-card[data-hveid][role='article']"));
      const hasLocalPack = Boolean(document.querySelector("div[data-local-pack]"));
      const hasVideoCarousel = Boolean(document.querySelector("g-scrolling-carousel"));
      const hasShopping = Boolean(document.querySelector("div[data-hveid][data-ved][data-ntp='1']"));

      return {
        featuredSnippet: hasFeaturedSnippet,
        peopleAlsoAsk: hasPeopleAlsoAsk,
        topStories: hasTopStories,
        localPack: hasLocalPack,
        videoCarousel: hasVideoCarousel,
        shoppingResults: hasShopping
      };
    })) as SerpFeatureSnapshot;

    // @ts-ignore - page.evaluate runs in browser context
    const organicResults = (await page.evaluate(() => {
      const nodes = Array.from(document.querySelectorAll("div#search div.g"));
      return nodes
        .map((node: any) => {
          const link = node.querySelector("a[href]");
          const title = node.querySelector("h3");
          const snippet = node.querySelector(".VwiC3b, .ap7Wnd");

          if (!link?.href || !title?.textContent) {
            return null;
          }

          return {
            url: link.href,
            title: title.textContent ?? "",
            snippet: snippet?.textContent ?? ""
          };
        })
        .filter(Boolean)
        .slice(0, 10);
    })) as Array<{ url: string; title: string; snippet: string }>;

    const enrichedResults = await enrichOrganicResults(organicResults);

    const difficulty = await scoreKeyword(enrichedResults, serpFeatures);

    return difficulty;
  } catch (error) {
    return {
      score: 0,
      serpFeatures: [],
      breakdown: {
        domainAuthority: 0,
        backlinks: 0,
        content: 0,
        serp: 0
      },
      notes: error instanceof Error ? error.message : "SERP fetch failed"
    };
  } finally {
    await browser.close().catch(() => undefined);
  }
}

async function launchBrowser(): Promise<Browser> {
  const executablePath = process.env.PUPPETEER_EXECUTABLE_PATH;
  const launchOptions = {
    headless: true,
    args: PUPPETEER_LAUNCH_ARGS,
    executablePath: executablePath && executablePath.length > 0 ? executablePath : undefined
  };
  return await puppeteer.launch(launchOptions);
}

async function enrichOrganicResults(results: Array<{ url: string; title: string; snippet: string }>): Promise<OrganicResult[]> {
  const subsets = results.slice(0, 5);
  const enriched = await Promise.all(
    subsets.map(async (result) => {
      const wordCount = await fetchWordCount(result.url);
      return {
        ...result,
        wordCount
      };
    })
  );
  return enriched;
}

async function fetchWordCount(url: string): Promise<number> {
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), CONTENT_FETCH_TIMEOUT_MS);

    const response = await fetch(url, {
      method: "GET",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36"
      }
    });

    clearTimeout(timeout);

    if (!response.ok) {
      return 0;
    }

    const html = await response.text();
    const $ = cheerio.load(html);
    const text = $("body").text();
    const words = text
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean);
    return words.length;
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      return 0;
    }
    return 0;
  }
}

async function scoreKeyword(organicResults: OrganicResult[], serpFeatures: SerpFeatureSnapshot): Promise<KeywordDifficultyInternalResult> {
  const uniqueDomains = organicResults.map((result) => extractDomain(result.url)).filter(Boolean) as string[];

  const openPageRankScores = await fetchOpenPageRankScores(uniqueDomains);

  const domainAuthorityScore = computeDomainAuthorityScore(uniqueDomains, openPageRankScores);
  const backlinkScore = computeBacklinkScore(uniqueDomains, openPageRankScores);
  const contentScore = computeContentScore(organicResults);
  const serpScore = computeSerpFeatureScore(serpFeatures);

  const score = Math.min(
    100,
    domainAuthorityScore * 0.35 + backlinkScore * 0.25 + contentScore * 0.2 + serpScore * 0.2
  );

  return {
    score,
    serpFeatures: extractSerpFeatureLabels(serpFeatures),
    breakdown: {
      domainAuthority: domainAuthorityScore,
      backlinks: backlinkScore,
      content: contentScore,
      serp: serpScore
    }
  };
}

function computeDomainAuthorityScore(
  domains: string[],
  authorityHints: Record<string, number>
): number {
  if (domains.length === 0) {
    return 0;
  }

  let cumulative = 0;

  domains.forEach((domain) => {
    const hinted = authorityHints[domain];
    if (Number.isFinite(hinted)) {
      cumulative += normalizeOpenPageRank(hinted);
      return;
    }

    const tld = domain.split(".").pop() ?? "";
    if (HIGH_AUTHORITY_DOMAINS.has(domain) || HIGH_AUTHORITY_DOMAINS.has(tld)) {
      cumulative += 90;
      return;
    }

    if (domain.length <= 12) {
      cumulative += 65;
    } else if (domain.includes("-")) {
      cumulative += 30;
    } else {
      cumulative += 55;
    }
  });

  return cumulative / domains.length;
}

function computeBacklinkScore(
  domains: string[],
  authorityHints: Record<string, number>
): number {
  if (domains.length === 0) {
    return 0;
  }

  let total = 0;
  domains.forEach((domain) => {
    const hinted = authorityHints[domain];
    if (Number.isFinite(hinted)) {
      total += Math.min(95, hinted * 10 + 15);
      return;
    }

    if (HIGH_AUTHORITY_DOMAINS.has(domain)) {
      total += 80;
      return;
    }

    if (domain.includes("reviews") || domain.includes("best")) {
      total += 50;
    } else {
      total += 40;
    }
  });

  return total / domains.length;
}

function computeContentScore(results: OrganicResult[]): number {
  if (results.length === 0) {
    return 0;
  }

  const averageWordCount = results.reduce((sum, result) => sum + result.wordCount, 0) / results.length;

  if (averageWordCount === 0) {
    return 35;
  }

  if (averageWordCount > 2000) {
    return 85;
  }

  if (averageWordCount > 1200) {
    return 70;
  }

  if (averageWordCount > 800) {
    return 55;
  }

  return 40;
}

function computeSerpFeatureScore(features: SerpFeatureSnapshot): number {
  let penalty = 0;

  if (features.featuredSnippet) penalty += 0.35;
  if (features.peopleAlsoAsk) penalty += 0.1;
  if (features.topStories) penalty += 0.1;
  if (features.localPack) penalty += 0.15;
  if (features.videoCarousel) penalty += 0.05;
  if (features.shoppingResults) penalty += 0.15;

  const base = 90 * (1 - Math.min(0.8, penalty));
  return Math.max(20, base);
}

function extractSerpFeatureLabels(features: SerpFeatureSnapshot): string[] {
  const labels: string[] = [];
  if (features.featuredSnippet) labels.push("Featured snippet");
  if (features.peopleAlsoAsk) labels.push("People also ask");
  if (features.topStories) labels.push("Top stories");
  if (features.localPack) labels.push("Local pack");
  if (features.videoCarousel) labels.push("Videos");
  if (features.shoppingResults) labels.push("Shopping");
  return labels;
}

function extractDomain(url: string): string | null {
  try {
    const domain = new URL(url).hostname.replace(/^www\./, "");
    return domain;
  } catch {
    return null;
  }
}

async function fetchOpenPageRankScores(domains: string[]): Promise<Record<string, number>> {
  const apiKey = process.env.OPENPAGERANK_API_KEY;
  if (!apiKey) {
    return {};
  }

  const uniqueDomains = Array.from(new Set(domains)).slice(0, 10);
  if (uniqueDomains.length === 0) {
    return {};
  }

  const query = uniqueDomains
    .map((domain) => `domains[]=${encodeURIComponent(domain)}`)
    .join("&");

  try {
    const response = await fetch(`https://openpagerank.com/api/v1.0/getPageRank?${query}`, {
      headers: {
        "API-OPR": apiKey,
        Accept: "application/json"
      }
    });

    if (!response.ok) {
      return {};
    }

    const payload = (await response.json()) as {
      response?: Array<{ domain: string; page_rank_integer?: number; page_rank_decimal?: number }>;
    };

    const scores: Record<string, number> = {};
    payload.response?.forEach((entry) => {
      if (!entry.domain) {
        return;
      }
      const score = entry.page_rank_decimal ?? entry.page_rank_integer;
      if (typeof score === "number" && Number.isFinite(score)) {
        scores[entry.domain] = score;
      }
    });

    return scores;
  } catch {
    return {};
  }
}

function normalizeOpenPageRank(score: number): number {
  // Open PageRank returns 0-10. Map to a 40-95 range to reflect SERP competitiveness.
  const clamped = Math.min(Math.max(score, 0), 10);
  return 40 + (clamped / 10) * 55;
}
