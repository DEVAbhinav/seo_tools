import { test, expect } from '@playwright/test';

test('keyword research tool should return results', async ({ page }) => {
    // Navigate to the keyword research page
    await page.goto('/keyword-research');

    // Check if the page title is correct
    await expect(page.locator('h1')).toContainText('Keyword Research Tool');

    // Fill in the search form
    await page.fill('input[name="seedKeyword"]', 'seo tools');

    // Submit the form
    await page.click('button[type="submit"]');

    // Wait for the results or error
    // We expect either a table of results or an error message
    const resultsTable = page.locator('table');
    const errorMessage = page.locator('.text-red-600');

    // Wait for either to appear
    await Promise.race([
        resultsTable.waitFor({ state: 'visible' }).catch(() => { }),
        errorMessage.waitFor({ state: 'visible' }).catch(() => { })
    ]);

    // Check if we got an error
    const isError = await errorMessage.isVisible();
    if (isError) {
        const errorText = await errorMessage.textContent();
        console.log(`Error encountered: ${errorText}`);
        // Fail the test if we see the specific error we are investigating
        if (errorText?.includes('Failed to fetch')) {
            throw new Error('Reproduced "Failed to fetch" error');
        }
    }

    // If no error, ensure results are visible
    await expect(resultsTable).toBeVisible();
});
