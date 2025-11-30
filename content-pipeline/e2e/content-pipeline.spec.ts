import { test, expect } from '@playwright/test';

test.describe('Content Pipeline E2E', () => {
  
  test.describe('Dashboard', () => {
    test('should load dashboard page', async ({ page }) => {
      await page.goto('/');
      
      // Wait for page to load
      await expect(page.locator('h1')).toContainText('Dashboard');
      
      // Take screenshot
      await page.screenshot({ path: 'e2e/screenshots/01-dashboard.png', fullPage: true });
      
      // Check for key elements
      await expect(page.locator('text=Overview')).toBeVisible();
    });
  });

  test.describe('Channels', () => {
    test('should display channel list', async ({ page }) => {
      await page.goto('/channels');
      
      await expect(page.locator('h1')).toContainText('Channels');
      await page.screenshot({ path: 'e2e/screenshots/02-channels-list.png', fullPage: true });
      
      // Check all 4 channels are shown (use headings for specificity)
      await expect(page.getByRole('heading', { name: 'Google My Business' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Facebook' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'Medium' })).toBeVisible();
      await expect(page.getByRole('heading', { name: 'YouTube' })).toBeVisible();
    });

    test('should connect a channel', async ({ page }) => {
      await page.goto('/channels');
      
      // Find and click the first Connect button (GMB)
      const connectButtons = page.locator('button:has-text("Connect")');
      await connectButtons.first().click();
      
      // Wait for connection to complete
      await page.waitForTimeout(500);
      
      // Check that status changed to Connected
      await expect(page.locator('text=Connected').first()).toBeVisible();
      
      await page.screenshot({ path: 'e2e/screenshots/03-channel-connected.png', fullPage: true });
    });
  });

  test.describe('Content Management', () => {
    test('should add and scrape a blog', async ({ page }) => {
      await page.goto('/content');
      
      await expect(page.locator('h1')).toContainText('Content Manager');
      await page.screenshot({ path: 'e2e/screenshots/04-content-empty.png', fullPage: true });
      
      // Click Add Blog button
      await page.click('button:has-text("Add Blog")');
      
      // Wait for modal
      await expect(page.locator('text=Add Blog URL')).toBeVisible();
      await page.screenshot({ path: 'e2e/screenshots/05-add-blog-modal.png', fullPage: true });
      
      // Enter a test URL
      await page.fill('input[type="url"]', 'https://example.com');
      await page.click('button:has-text("Add & Scrape")');
      
      // Wait for scraping to complete (blog card to appear)
      await page.waitForTimeout(3000);
      
      await page.screenshot({ path: 'e2e/screenshots/06-blog-added.png', fullPage: true });
      
      // Verify blog appears in the list
      await expect(page.locator('.card').first()).toBeVisible();
    });
  });

  test.describe('Distribution Pipeline', () => {
    test.beforeEach(async ({ page }) => {
      // Ensure we have a channel connected and blog ready
      await page.goto('/channels');
      const connectBtn = page.locator('button:has-text("Connect")').first();
      if (await connectBtn.isVisible()) {
        await connectBtn.click();
        await page.waitForTimeout(500);
      }
      
      // Add a blog if none exists
      await page.goto('/content');
      const addBlogBtn = page.locator('button:has-text("Add Blog")');
      if (await addBlogBtn.isVisible()) {
        await addBlogBtn.click();
        await page.fill('input[type="url"]', 'https://example.com');
        await page.click('button:has-text("Add & Scrape")');
        await page.waitForTimeout(3000);
      }
    });

    test('should display pipeline page', async ({ page }) => {
      await page.goto('/pipeline');
      
      await expect(page.locator('h1')).toContainText('Distribution Pipeline');
      await page.screenshot({ path: 'e2e/screenshots/07-pipeline-empty.png', fullPage: true });
      
      // Check Kanban columns exist
      await expect(page.locator('text=Pending')).toBeVisible();
      await expect(page.locator('text=Processing')).toBeVisible();
      await expect(page.locator('text=Completed')).toBeVisible();
    });

    test('should create a distribution', async ({ page }) => {
      await page.goto('/pipeline');
      
      // Click New Distribution button (using role for specificity)
      await page.getByRole('button', { name: 'New Distribution' }).click();
      
      // Wait for modal heading to appear
      await expect(page.getByRole('heading', { name: 'New Distribution' })).toBeVisible();
      await page.screenshot({ path: 'e2e/screenshots/08-new-distribution-modal.png', fullPage: true });
      
      // Select a blog (if available)
      const blogSelect = page.locator('select');
      const options = await blogSelect.locator('option').count();
      if (options > 1) {
        await blogSelect.selectOption({ index: 1 });
      }
      
      // Select a channel (click the first channel card)
      const channelButtons = page.locator('button:has-text("Google My Business"), button:has-text("Facebook")');
      if (await channelButtons.first().isVisible()) {
        await channelButtons.first().click();
      }
      
      await page.screenshot({ path: 'e2e/screenshots/09-distribution-configured.png', fullPage: true });
      
      // Submit
      await page.click('button:has-text("Distribute Now")');
      
      // Wait for processing
      await page.waitForTimeout(3000);
      
      await page.screenshot({ path: 'e2e/screenshots/10-distribution-processing.png', fullPage: true });
    });
  });

  test.describe('Analytics', () => {
    test('should display analytics page', async ({ page }) => {
      await page.goto('/analytics');
      
      await expect(page.locator('h1')).toContainText('Analytics');
      await page.screenshot({ path: 'e2e/screenshots/11-analytics.png', fullPage: true });
      
      // Check for metric cards
      await expect(page.locator('text=Total Reach')).toBeVisible();
      await expect(page.locator('text=Engagement')).toBeVisible();
    });
  });

  test.describe('Settings', () => {
    test('should display settings page', async ({ page }) => {
      await page.goto('/settings');
      
      await expect(page.locator('h1')).toContainText('Settings');
      await page.screenshot({ path: 'e2e/screenshots/12-settings.png', fullPage: true });
      
      // Check system status section
      await expect(page.locator('text=System Status')).toBeVisible();
      await expect(page.getByText('Online', { exact: true })).toBeVisible();
    });
  });
});
