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
export declare function calculateKeywordDifficulty(keyword: string): Promise<KeywordDifficultyInternalResult>;
export {};
//# sourceMappingURL=keyword-difficulty.service.d.ts.map