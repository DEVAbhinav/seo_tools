/**
 * Main cron job: Check keywords based on position-based schedule
 * Runs daily at 3 AM
 */
export declare function positionBasedRankChecker(): Promise<void>;
/**
 * Calculate next check date based on position
 */
export declare function calculateNextCheck(position: number | null): Date;
/**
 * Check all keywords for a specific page immediately (user-triggered)
 */
export declare function checkPageRankings(pageUrl: string): Promise<Array<{
    keyword: string;
    position: number | null;
    previousPosition: number | null;
    change: number;
}>>;
//# sourceMappingURL=position-based-rank-checker.d.ts.map