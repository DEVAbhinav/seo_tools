# Keyword Planner (Real-time)

This package implements the **Keyword Research Tool (F3)** defined in the PRD. It combines Google Keyword Planner metrics with a real-time SERP difficulty analysis powered by Puppeteer.

## Features

- Real-time seed keyword lookup via the Google Ads Keyword Plan Idea Service.
- Configurable geo and language targeting.
- Custom keyword difficulty score combining:
  - Domain authority heuristics for top organic competitors.
  - Backlink proxy scoring based on SERP composition.
  - Content depth estimates by scraping the first five organic results.
  - SERP feature impact (featured snippet, local pack, shopping, etc.).
- Interactive dashboard built with Next.js that runs the complete workflow end to end.

## Prerequisites

1. **Node.js 18+** (Next.js 14 requires Node 18).
2. **Google Ads API credentials** with Keyword Planner access:
   - Enable the Google Ads API in Google Cloud Console.
   - Create OAuth2 credentials (Web application) and download the client ID/secret.
   - Generate a refresh token for the Google Ads account you want to query.
   - Request a developer token in the Google Ads UI (test mode works for development).
   - Record the `customer_id` (and optional `login_customer_id` if you manage MCC accounts).
3. (Recommended) Install system Chromium/Chrome and pass the path through `PUPPETEER_EXECUTABLE_PATH` when deploying on a VM to avoid downloading Chromium with every build.

## Getting Started

```bash
cd keyword-planner
cp .env.example .env.local
# fill in the required Google Ads fields in .env.local

npm install
npm run dev
```

- The app will start on `http://localhost:3000`.
- Submit a seed keyword to fetch ideas and calculate the real-time difficulty scores.

## Environment Variables

| Variable | Required | Description |
| --- | --- | --- |
| `GOOGLE_ADS_CLIENT_ID` | ✅ | OAuth2 client ID for Google Ads API |
| `GOOGLE_ADS_CLIENT_SECRET` | ✅ | OAuth2 client secret |
| `GOOGLE_ADS_REFRESH_TOKEN` | ✅ | Refresh token tied to the Google Ads account |
| `GOOGLE_ADS_DEVELOPER_TOKEN` | ✅ | Developer token for Google Ads API |
| `GOOGLE_ADS_CUSTOMER_ID` | ✅ | Customer ID whose Keyword Planner data you want |
| `GOOGLE_ADS_LOGIN_CUSTOMER_ID` | ➖ | Manager account ID (only if applicable) |
| `PUPPETEER_EXECUTABLE_PATH` | ➖ | Path to Chromium/Chrome binary on your VM |
| `KEYWORD_DIFFICULTY_MAX_RESULTS` | ➖ | Cap for how many keywords trigger SERP scraping per request |
| `SERP_FETCH_TIMEOUT_MS` | ➖ | Timeout for SERP navigation |
| `OPENPAGERANK_API_KEY` | ➖ | Optional heuristics API key (currently unused but scaffolded) |
| `NEXT_PUBLIC_DEFAULT_GEO` | ➖ | Default geo target constant for the UI |
| `NEXT_PUBLIC_DEFAULT_LANGUAGE` | ➖ | Default language constant for the UI |

## Testing Checklist

- [ ] `npm run lint`
- [ ] `npm run dev` and verify keyword ideas return successfully.
- [ ] Inspect the Network tab for `/api/keyword-research` to confirm real-time responses.
- [ ] Verify SERP scraping works on your VM (Chromium path, permissions, and network access).

## Deployment Notes

- Running Puppeteer in serverless platforms (e.g. Vercel free tier) is not recommended. Deploy this app on the same VM used for scraping to ensure Chromium access and avoid cold starts.
- Set `PUPPETEER_EXECUTABLE_PATH` to your system Chrome to reduce launch times.
- Restrict public access by adding authentication (NextAuth, password) before exposing the dashboard on the internet.
