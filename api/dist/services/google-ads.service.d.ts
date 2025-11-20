import type { KeywordIdeaResult } from "../types/keyword.js";
interface GenerateKeywordIdeasParams {
    seedKeyword: string;
    geoTargetConstants: string[];
    languageConstant: string;
    maxResults: number;
}
export declare function generateKeywordIdeas({ seedKeyword, geoTargetConstants, languageConstant, maxResults }: GenerateKeywordIdeasParams): Promise<KeywordIdeaResult[]>;
export {};
//# sourceMappingURL=google-ads.service.d.ts.map