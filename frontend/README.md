# SEO Dashboard - Frontend

Next.js static web application for the custom SEO Dashboard. Designed to be deployed to **Azure Static Web Apps** and connect to a separate Node.js backend API.

## Features

- **Keyword Research Tool**: Real-time keyword analysis with Google Keyword Planner + custom KD scoring
- **GSC Dashboard**: Traffic insights from Google Search Console (coming soon)
- **Rank Tracker**: Track keyword positions over time (coming soon)
- **Backlink Monitor**: Monitor backlink profile changes (coming soon)
- **Site Health**: Technical SEO audits (coming soon)

## Architecture

This is a **static Next.js app** (`output: 'export'`) that:
- Runs entirely in the browser (no Next.js API routes)
- Calls a separate Node.js backend API for all data fetching
- Can be deployed to Azure Static Web Apps, Vercel, Netlify, or any static host
- Uses client-side state management (React hooks)

## Prerequisites

- **Node.js 18+** and **npm**
- A running instance of the **SEO Tools API** (see `/api/README.md`)

## Getting Started

```bash
cd frontend
cp .env.local.example .env.local
# Edit .env.local and set NEXT_PUBLIC_API_URL to your backend API URL

npm install
npm run dev
```

The app will start on `http://localhost:3000`.

## Environment Variables

| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | ✅ | Backend API base URL (e.g., `http://localhost:3001` for local dev, `https://your-api.example.com` for production) |
| `NEXT_PUBLIC_DEFAULT_GEO` | ➖ | Default geo target constant for keyword research form |
| `NEXT_PUBLIC_DEFAULT_LANGUAGE` | ➖ | Default language constant for keyword research form |

**Important**: All variables must be prefixed with `NEXT_PUBLIC_` to be available in the browser.

## Development

```bash
npm run dev       # Start dev server on http://localhost:3000
npm run build     # Build static export to out/
npm run lint      # Check code quality
```

## Deployment to Azure Static Web Apps

### Step 1: Create Azure Static Web App

1. Go to [Azure Portal](https://portal.azure.com) → Create Resource → Static Web App
2. **Source**: GitHub (connect your repo)
3. **Build Details**:
   - **App location**: `/frontend`
   - **API location**: Leave empty (we use a separate API)
   - **Output location**: `out`
4. Click **Review + Create**

### Step 2: Configure Build

Azure will auto-generate a GitHub Actions workflow. Update `.github/workflows/azure-static-web-apps-xxx.yml`:

```yaml
env:
  APP_LOCATION: "/frontend"
  OUTPUT_LOCATION: "out"
  
# Add environment variables
  NEXT_PUBLIC_API_URL: ${{ secrets.API_URL }}
```

### Step 3: Set Environment Variables in Azure

1. Go to your Static Web App in Azure Portal
2. Navigate to **Configuration** → **Application settings**
3. Add:
   - `NEXT_PUBLIC_API_URL` = Your backend API URL (e.g., `https://your-vm-ip:3001` or behind a reverse proxy)
   - `NEXT_PUBLIC_DEFAULT_GEO` = `geoTargetConstants/1023191`
   - `NEXT_PUBLIC_DEFAULT_LANGUAGE` = `languageConstants/1000`

### Step 4: Configure CORS on Backend API

Update your backend `.env` file:

```bash
ALLOWED_ORIGINS=https://your-app.azurestaticapps.net,http://localhost:3000
```

### Step 5: Deploy

Push to your GitHub repo. Azure Static Web Apps will automatically build and deploy the frontend.

```bash
git add .
git commit -m "Configure Azure Static Web App"
git push origin main
```

## Project Structure

```
frontend/
├── app/
│   ├── layout.tsx             # Root layout with global styles
│   ├── page.tsx               # Home page (keyword research)
│   ├── globals.css            # Global styles
│   ├── components/            # React components
│   │   ├── KeywordSearchForm.tsx
│   │   └── KeywordResultsTable.tsx
│   └── types/                 # TypeScript interfaces
│       └── keyword.ts
├── package.json
├── tsconfig.json
├── next.config.mjs            # Next.js config (static export)
└── .env.local                 # Local environment variables
```

## Adding New Pages/Features

### Example: GSC Dashboard Page

1. Create `app/gsc/page.tsx`:
   ```tsx
   export default function GSCPage() {
     return <div>GSC Dashboard</div>;
   }
   ```

2. Add navigation in `app/layout.tsx`

3. Create API client:
   ```tsx
   const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/gsc/performance`);
   ```

4. Update backend API with new route

## Troubleshooting

**Blank page after deployment**  
- Check that `NEXT_PUBLIC_API_URL` is set correctly in Azure configuration
- Verify API is accessible from Azure (not blocked by firewall)

**CORS errors**  
- Ensure your Azure Static Web App URL is in the backend's `ALLOWED_ORIGINS`

**API calls fail in production**  
- Check that your backend API is running and accessible from the internet
- If API is on a VM, ensure ports are open and SSL is configured (recommend using Nginx as reverse proxy)

**Environment variables not working**  
- Variables must be prefixed with `NEXT_PUBLIC_`
- Set them in Azure Portal → Static Web App → Configuration
- Rebuild and redeploy after changing variables

## Performance

- Static export enables CDN caching
- All API calls are client-side, reducing backend load during page loads
- Consider adding loading skeletons and optimistic UI updates

## Security

- Never expose API keys or secrets in frontend code
- All sensitive credentials stay in the backend API
- Use HTTPS for both frontend and backend in production
- Consider adding authentication (e.g., Azure AD, Auth0) for production use

## License

ISC
