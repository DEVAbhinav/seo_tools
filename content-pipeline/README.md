# Content Pipeline Manager

A multi-channel content distribution platform that takes blog URLs and distributes formatted content to Google My Business, Facebook, Medium, and YouTube.

## Features

- 📥 **Blog Scraping**: Automatically extract content from any blog URL
- 🔄 **Multi-Channel Distribution**: Post to GMB, Facebook, Medium, and YouTube
- 📊 **Analytics Dashboard**: Track engagement across all channels
- ⏰ **Scheduling**: Schedule posts for later or distribute immediately
- 🔄 **Retry Mechanism**: Automatic retries for failed posts
- 📱 **Real-time Updates**: Live status updates via WebSocket

## Project Structure

```
content-pipeline/
├── src/                    # Backend (Node.js + Express)
│   ├── server.ts           # Main server entry
│   ├── config/             # Database configuration
│   ├── db/                 # MongoDB models
│   ├── api/                # API routes
│   ├── services/           # Business logic
│   ├── adapters/           # Channel adapters
│   └── jobs/               # Background job workers
└── frontend/               # Frontend (Next.js)
    ├── app/                # Pages & layouts
    ├── components/         # React components
    └── lib/                # API client & utilities
```

## Getting Started

### Prerequisites

- Node.js 18+
- MongoDB (local or Atlas)
- Redis (for job queue)
- OAuth credentials for channels (GMB, Facebook, YouTube)
- Medium Integration Token

### Backend Setup

1. Install dependencies:
```bash
cd content-pipeline
npm install
```

2. Create `.env` file from example:
```bash
cp .env.example .env
```

3. Configure your environment variables:
```env
# Database
MONGODB_URI=mongodb://localhost:27017/content-pipeline
REDIS_URL=redis://localhost:6379

# Google OAuth (for GMB and YouTube)
GOOGLE_CLIENT_ID=your-client-id
GOOGLE_CLIENT_SECRET=your-client-secret
GOOGLE_REDIRECT_URI=http://localhost:4000/api/v1/channels/google/callback

# Facebook OAuth
FACEBOOK_APP_ID=your-app-id
FACEBOOK_APP_SECRET=your-app-secret
FACEBOOK_REDIRECT_URI=http://localhost:4000/api/v1/channels/facebook/callback

# Security
ENCRYPTION_KEY=your-32-char-encryption-key-here

# Frontend URL (for CORS)
FRONTEND_URL=http://localhost:3000
```

4. Start the backend:
```bash
npm run dev
```

### Frontend Setup

1. Install dependencies:
```bash
cd frontend
npm install
```

2. Create `.env.local`:
```bash
cp .env.local.example .env.local
```

3. Start the development server:
```bash
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Channel Setup

### Google My Business
1. Create a project in [Google Cloud Console](https://console.cloud.google.com)
2. Enable the Google My Business API
3. Configure OAuth consent screen
4. Create OAuth 2.0 credentials
5. Add redirect URI: `http://localhost:4000/api/v1/channels/google/callback`

### Facebook Pages
1. Create a Facebook App at [developers.facebook.com](https://developers.facebook.com)
2. Add "Facebook Login" product
3. Configure OAuth settings
4. Request `pages_manage_posts` permission

### Medium
1. Go to [Medium Settings → Security](https://medium.com/me/settings/security)
2. Generate an Integration Token
3. Enter the token in the app's Channel settings

### YouTube
1. Use the same Google Cloud project as GMB
2. Enable the YouTube Data API v3
3. The same OAuth credentials work for both

## API Endpoints

### Blogs
- `GET /api/v1/blogs` - List all blogs
- `POST /api/v1/blogs` - Add a new blog URL
- `POST /api/v1/blogs/:id/scrape` - Scrape content from URL
- `DELETE /api/v1/blogs/:id` - Delete a blog

### Distributions
- `GET /api/v1/distributions` - List all distributions
- `POST /api/v1/distributions` - Create new distribution
- `POST /api/v1/distributions/:id/retry` - Retry failed jobs
- `POST /api/v1/distributions/:id/cancel` - Cancel pending jobs

### Channels
- `GET /api/v1/channels` - List all channels
- `GET /api/v1/channels/:name/connect` - Start OAuth flow
- `POST /api/v1/channels/:name/disconnect` - Disconnect channel

### Analytics
- `GET /api/v1/analytics/dashboard` - Dashboard summary
- `GET /api/v1/analytics/blog/:id` - Blog-specific analytics
- `GET /api/v1/analytics/channel/:name` - Channel analytics

## Tech Stack

### Backend
- Node.js + Express.js
- TypeScript
- MongoDB (Mongoose)
- Redis + BullMQ (Job Queue)
- Socket.io (Real-time updates)

### Frontend
- Next.js 14 (App Router)
- React 18
- Tailwind CSS
- React Query (TanStack Query)
- Socket.io Client

## UI Theme

The app uses a "Light Aquatic" theme:
- **Primary Color**: Ocean Teal `#0891B2`
- **Background**: White / Slate-50
- **Cards**: Rounded with subtle shadows
- **Typography**: System fonts

## License

MIT
