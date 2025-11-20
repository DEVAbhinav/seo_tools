# Custom SEO Dashboard: Product Requirements Document (PRD)

**Project:** Custom SEO Dashboard for `kashitaxi.in`  
**Objective:** To build a custom, in-house SEO dashboard to replace expensive tools like Ahrefs/SEMrush. The system will provide core SEO analytics using a modern web stack and focus on free, reliable data sources.  
**Date:** October 2025

---

## 1. Core Principles & Strategy

- **Data Source Priority:** Rely primarily on free, high-quality APIs (Google Search Console, Google Keyword Planner) and custom scraping (Puppeteer).
- **Cost-Efficiency:** Target a **$0/month** operational cost by leveraging a powerful VM for scraping and free tiers for hosting/database.
- **Technology:**
    - **Frontend:** React (Next.js) with TypeScript
    - **Backend:** Node.js (Next.js API Routes or Express)
    - **Database:** MongoDB local hosted
    - **Scraping:** Puppeteer for rank tracking and SERP analysis.
- **Data Ownership:** All collected data will be stored in our own database for full control and historical analysis.

---

## 2. Core Features

### F1: Google Search Console (GSC) Dashboard
The GSC dashboard is the source of truth for performance data.

- **Requirements:**
    - Integrate with the Google Search Console API.
    - Fetch and store daily data on clicks, impressions, CTR, and average position.
    - Data must be dimensioned by `query`, `page`, `device`, and `date`.
- **Key Reports:**
    - **Performance Summary:** Trend charts for key metrics over time.
    - **Top Keywords:** Keywords driving the most clicks and impressions.
    - **Opportunity Keywords:** High-impression, low-CTR keywords.
    - **Content Decay:** Pages with declining traffic.

### F2: Keyword Rank Tracker
Track Google search rankings for target keywords.

- **Requirements:**
    - Use **Puppeteer** to perform daily Google searches for a list of target keywords (500+).
    - The scraping job must run on a VM as an overnight process.
    - Store historical ranking data (position, URL) for at least 12 months.
    - Track rankings for both desktop and mobile user agents.
    - Identify the top 10 competitors for each tracked keyword.
- **Data Points (per keyword, per day):**
    - `keyword`, `date`, `position`, `url`, `competitors` (top 10), `serpFeatures`.
- **UI:**
    - Historical line charts for rank evolution.
    - Table view with current position, change, and target URL.

### F3: Keyword Research Tool
Discover and analyze new keywords in real-time.

- **Requirements:**
    - Provide a real-time, interactive interface for keyword analysis.
    - Integrate with the **Google Keyword Planner API** to get search volume and related keywords on-demand.
    - Implement a **DIY Keyword Difficulty (KD)** score, calculated in real-time when a user analyzes a keyword.
- **KD Algorithm:**
    - The KD score will be calculated by a custom algorithm that analyzes the SERP for a given keyword using Puppeteer.
    - **Factors:**
        1.  **Domain Strength:** Average Domain Authority of top 10 results (use a free API like Moz or estimate).
        2.  **Backlinks:** Average number of backlinks to the top 10 pages.
        3.  **Content:** Word count and presence of high-authority domains (Wikipedia, .gov).
        4.  **SERP Features:** Presence of Featured Snippets, Knowledge Panels, etc.
- **UI:**
    - Input for a seed keyword.
    - Output a list of related keywords with their `searchVolume` and calculated `difficulty` instantly.

### F4: Backlink Monitor
Track the website's backlink profile using free data.

- **Requirements:**
    - Use the **Google Search Console API** as the primary data source for backlinks.
    - Fetch and store all linking domains and pages.
    - Track new and lost backlinks by comparing daily/weekly snapshots.
- **Key Reports:**
    - Summary of total backlinks and referring domains.
    - Lists of new and lost backlinks.
    - Top anchor text distribution.

### F5: On-Page SEO Analyzer
Audit the on-page SEO of any given URL.

- **Requirements:**
    - Use **Puppeteer** to crawl a URL and analyze its content.
    - Checks to perform:
        - **HTML Tags:** Title tag (length, keyword presence), Meta description (length, CTA), Heading structure (H1, H2s).
        - **Content:** Word count, keyword density, image alt text presence.
        - **Links:** Count of internal and external links.
- **Output:** An SEO score (0-100) with a list of actionable recommendations.

### F6: Technical SEO & Site Health
Monitor the overall technical health of the site.

- **Requirements:**
    - Integrate with the **Lighthouse API** (or run Lighthouse via Puppeteer) to get performance and technical SEO scores.
    - Use the **GSC API** to monitor:
        - Core Web Vitals (LCP, FID, CLS).
        - Indexation status and errors.
        - Mobile usability issues.
        - Sitemap status.
- **UI:** A site health dashboard with key metrics and error lists.

### F7: Automated Reporting
Generate and send automated SEO reports.

- **Requirements:**
    - Create a cron job to generate weekly and monthly summary reports.
    - Reports should be sent via email.
    - **Weekly Report:** Summary of ranking changes, traffic overview, and new critical issues.
    - **Monthly Report:** Detailed analysis of all key areas (rankings, traffic, backlinks, site health).

---

## 3. Data Models (MongoDB Schema)

- **`keywords`**: Stores target keywords and their metadata (`keyword`, `priority`, `category`).
- **`rankings`**: Historical daily rank data (`keywordId`, `date`, `position`, `url`, `competitors`).
- **`gsc_data`**: Raw performance data from GSC (`query`, `page`, `date`, `clicks`, `impressions`, `ctr`, `position`).
- **`backlinks`**: Backlink data from GSC (`sourceUrl`, `targetUrl`, `anchorText`, `firstSeen`).
- **`pages`**: On-page audit results for site URLs (`url`, `seoScore`, `issues`, `lastAudited`).
- **`alerts`**: System-generated alerts (`type`, `severity`, `message`, `read`).

---

## 4. Out of Scope (Future Considerations)

- **Paid API Integrations:** No integration with DataForSEO, Ahrefs, or other paid services in v1.
- **Real-time Tracking:** All tracking will be done via scheduled cron jobs (daily/weekly), not in real-time.
- **Advanced Competitor Analysis:** Features like competitor traffic estimation or full keyword gap analysis are not included in v1.
- **UI/UX Polish:** Initial focus is on functionality. Advanced UI/UX will be a fast follow.