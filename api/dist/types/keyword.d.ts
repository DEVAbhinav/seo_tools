export interface KeywordIdeaResult {
    keyword: string;
    googleMetrics: {
        avgMonthlySearches: number | null;
        competition: "UNKNOWN" | "LOW" | "MEDIUM" | "HIGH";
        competitionIndex: number | null;
        lowTopOfPageBidMicros: number | null;
        highTopOfPageBidMicros: number | null;
    };
    difficulty: {
        score: number | null;
        serpFeatures: string[];
        breakdown?: {
            domainAuthority: number;
            backlinks: number;
            content: number;
            serp: number;
        };
        notes?: string;
    };
}
export interface KeywordResearchResponse {
    seedKeyword: string;
    generatedAt: string;
    results: KeywordIdeaResult[];
    meta: {
        languageConstant: string;
        geoTargetConstants: string[];
        maxResults: number;
        includeSerpAnalysis: boolean;
    };
}
export interface KeywordIdeaInput {
    seedKeyword: string;
    geoTargetConstants: string[];
    languageConstant: string;
    maxResults: number;
    includeSerpAnalysis: boolean;
}
//# sourceMappingURL=keyword.d.ts.map