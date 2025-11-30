# Project: Unified SEO Tools & Content Pipeline

## Overview
This project is a comprehensive SEO and Content Marketing platform that consolidates keyword research, rank tracking, domain management, and multi-channel content distribution into a single unified interface.

## Architecture

### Frontend (Port 3001)
- **Framework**: Next.js 14 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS with "Lucid Air" theme (off-white backgrounds, flat design)
- **State Management**: React Hooks
- **Key Components**:
  - `CommandCenter`: Global search and navigation
  - `SmartGrid`: Dashboard layout with tool cards
  - `ToolCard`: Individual feature entry points
- **Location**: `/content-pipeline/frontend`

### Backend (Port 4000)
- **Runtime**: Node.js
- **Framework**: Express.js
- **Language**: TypeScript
- **Real-time**: Socket.io (for content pipeline updates)
- **Database**: MongoDB (Mongoose ORM)
- **Queues**: Redis + BullMQ (for background jobs like scraping and distribution)
- **Location**: `/api`

## Core Features

### 1. SEO Tools
- **Keyword Research**: Google Keyword Planner integration, SERP difficulty scoring.
- **Domain Management**: GSC integration, auto-discovery of keywords.
- **Rank Tracking**: Daily rank monitoring for tracked keywords.

### 2. Content Pipeline
- **Blog Management**: Scrape, edit, and manage blog posts.
- **Multi-Channel Distribution**: Publish to GMB, Facebook, Medium, YouTube.
- **Analytics**: Aggregated engagement metrics across channels.
- **Pipeline Manager**: Visual status of distribution jobs.

## Project Structure

```
seo_tools/
├── api/                        # Unified Backend
│   ├── src/
│   │   ├── routes/             # API Endpoints
│   │   ├── services/           # Business Logic
│   │   ├── db/                 # Mongoose Models
│   │   ├── jobs/               # BullMQ Workers
│   │   └── server.ts           # Entry Point
│   └── .env                    # Environment Variables
│
├── content-pipeline/
│   └── frontend/               # Unified Frontend
│       ├── app/                # Next.js Pages
│       ├── components/         # React Components
│       ├── lib/                # Utilities & API Client
│       └── e2e/                # Playwright Tests
│
└── .github/
    └── agent.md                # This file
```

## Setup & Development

### Prerequisites
- MongoDB (localhost:27017)
- Redis (localhost:6379)
- Node.js 18+

### Running the Project
1. **Backend**:
   ```bash
   cd api
   PORT=4000 npm run dev
   ```
2. **Frontend**:
   ```bash
   cd content-pipeline/frontend
   npm run dev
   ```

### Testing
- **E2E**: `npx playwright test` (in frontend dir)

## Key Design Principles ("Lucid Air")
- **Radical Clarity**: High contrast, minimal noise.
- **Search-First**: Command center is the primary navigation.
- **Cognitive Offloading**: History tracking, smart defaults.
- **Aesthetics**: `#F9FAFB` background, `#4F46E5` primary action color.
