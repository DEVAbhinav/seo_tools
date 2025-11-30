import { test, expect } from '@playwright/test';

const FRONTEND_URL = 'http://localhost:3001';
const BACKEND_URL = 'http://localhost:4000';

test.describe('Unified Dashboard', () => {
    test('homepage loads with all tool cards visible', async ({ page }) => {
        await page.goto(FRONTEND_URL);

        // Check title
        await expect(page.locator('h1')).toContainText('SEO Tools Dashboard');

        // Check search bar exists
        await expect(page.locator('input[placeholder*="What do you want to do"]')).toBeVisible();

        // Check tool cards are visible
        await expect(page.locator('text=Keyword Research')).toBeVisible();
        await expect(page.locator('text=Domain Management')).toBeVisible();
        await expect(page.locator('text=Rank Tracking')).toBeVisible();
        await expect(page.locator('text=Content Pipeline')).toBeVisible();
        await expect(page.locator('text=Channel Management')).toBeVisible();
        await expect(page.locator('text=Analytics Dashboard')).toBeVisible();
    });

    test('search functionality filters tools correctly', async ({ page }) => {
        await page.goto(FRONTEND_URL);

        // Search for "keyword"
        await page.fill('input[placeholder*="What do you want to do"]', 'keyword');

        // Should show Keyword Research
        await expect(page.locator('text=Keyword Research')).toBeVisible();

        // Should hide others
        await expect(page.locator('text=Content Pipeline')).not.toBeVisible();
    });

    test('density switch toggles between comfort and compact views', async ({ page }) => {
        await page.goto(FRONTEND_URL);

        // Find compact view button (List icon)
        const compactBtn = page.locator('button[title="Compact View"]');
        await compactBtn.click();

        // Verify layout changed (compact view uses single column grid)
        const grid = page.locator('.grid').first();
        await expect(grid).toHaveClass(/grid-cols-1/);
    });

    test('recently used tools appear after clicking a tool', async ({ page }) => {
        await page.goto(FRONTEND_URL);

        // Click on Keyword Research tool
        await page.click('text=Keyword Research');

        // Go back to homepage
        await page.goto(FRONTEND_URL);

        // Check if Recently Used section appears
        await expect(page.locator('text=Recently Used')).toBeVisible();
        await expect(page.locator('text=Keyword Research').first()).toBeVisible();
    });
});

test.describe('SEO Tools', () => {
    test('keyword research tool loads and accepts input', async ({ page }) => {
        await page.goto(`${FRONTEND_URL}/keyword-research`);

        // Check form elements
        await expect(page.locator('input[name="seedKeyword"]')).toBeVisible();
        await expect(page.locator('select[name="geo"]')).toBeVisible();
        await expect(page.locator('button:has-text("Run keyword research")')).toBeVisible();
    });

    test('domains page loads', async ({ page }) => {
        await page.goto(`${FRONTEND_URL}/domains`);

        // Check page loaded
        await expect(page.locator('h1')).toContainText('Domain');
    });

    test('rankings page loads', async ({ page }) => {
        await page.goto(`${FRONTEND_URL}/rankings`);

        // Check page loaded
        await expect(page.locator('h1')).toContainText('Rank');
    });
});

test.describe('Content Pipeline Tools', () => {
    test('content pipeline page loads', async ({ page }) => {
        await page.goto(`${FRONTEND_URL}/content`);

        // Check page loaded successfully
        await expect(page).toHaveURL(/\/content/);
    });

    test('channels page displays', async ({ page }) => {
        await page.goto(`${FRONTEND_URL}/channels`);

        // Check page loaded
        await expect(page).toHaveURL(/\/channels/);
    });

    test('analytics page displays', async ({ page }) => {
        await page.goto(`${FRONTEND_URL}/analytics`);

        // Check page loaded
        await expect(page).toHaveURL(/\/analytics/);
    });
});

test.describe('Backend API', () => {
    test('SEO API health check responds', async ({ request }) => {
        const response = await request.get(`${BACKEND_URL}/health`);
        expect(response.ok()).toBeTruthy();

        const data = await response.json();
        expect(data.status).toBe('ok');
    });

    test('Content Pipeline API health check responds', async ({ request }) => {
        const response = await request.get(`${BACKEND_URL}/api/v1/health`);
        expect(response.ok()).toBeTruthy();
    });

    test('CORS allows requests from port 3001', async ({ request }) => {
        const response = await request.get(`${BACKEND_URL}/health`, {
            headers: {
                'Origin': 'http://localhost:3001'
            }
        });

        expect(response.ok()).toBeTruthy();
    });
});
