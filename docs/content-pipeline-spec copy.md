# CONTENT PIPELINE MANAGER - DETAILED REQUIREMENTS DOCUMENT

**Version:** 1.0  
**Date:** November 27, 2025  
**Purpose:** Multi-channel content distribution automation platform built on JavaScript full-stack with MongoDB  
**Project Status:** Requirements & Design Phase (Ready for Development)

---

## TABLE OF CONTENTS

1. Executive Summary
2. System Architecture Overview
3. Core Features & Functionality
4. Content Management & Distribution
5. Monitoring & Analytics
6. Channel Integration Details
7. Database Schema Design
8. API Specifications
9. User Interface & Design
10. Security & Compliance
11. Deployment & Operations
12. Development Roadmap

---

## 1. EXECUTIVE SUMMARY

### Vision
Build a streamlined, extensible content distribution platform that automates the process of taking a single blog post and intelligently distributing it across multiple social media channels (GMB, Medium, Facebook, YouTube) with channel-specific formatting, scheduling, and performance tracking.

### Core Value Proposition
- **Single Source of Truth:** One blog URL input
- **Automatic Distribution:** Intelligent, channel-specific content adaptation
- **Extensible Architecture:** Easy to add new channels without rewriting core logic
- **Performance Visibility:** Real-time tracking of content performance across all channels
- **Minimal Manual Effort:** ~5 minutes per blog to full distribution across 4+ channels

### Target Users
- Content marketing teams (small-medium businesses)
- Solopreneurs managing multiple content channels
- Travel/tourism businesses (like KashiTaxi) scaling content reach
- Digital agencies managing multiple client accounts

### Success Metrics
- Blog-to-distribution time: < 5 minutes per piece
- Content delivery success rate: > 99%
- Channel-specific engagement tracking: Real-time updates
- System uptime: > 99.5%

---

## 2. SYSTEM ARCHITECTURE OVERVIEW

### 2.1 Technology Stack

**Frontend:**
- React 18+ with TypeScript
- Next.js for routing and SSR
- Tailwind CSS for styling
- Redux Toolkit for state management
- React Query for server state

**Backend:**
- Node.js + Express.js
- TypeScript for type safety
- Socket.io for real-time updates
- Bull/BullMQ for job queuing
- Axios for HTTP requests

**Database:**
- MongoDB (primary data store)
- Redis (cache layer, job queue)
- MongoDB Atlas (cloud hosting recommended)

**External Integrations:**
- Google APIs (Google My Business, YouTube)
- Meta APIs (Facebook Pages, Instagram)
- Medium API
- Webhooks for content monitoring

**Deployment:**
- Docker containerization (Not needed now)
- Docker Compose for local development (Not Needed now)
- CI/CD: GitHub Actions or GitLab CI (Will use it to deploy. Its already setup in project)
- Hosting: Local server as already used using Github actions

### 2.2 High-Level Architecture

The system flows as follows:

1. **User Input:** Blog URL entered into the platform
2. **Content Extraction:** System scrapes and parses blog content
3. **Content Formatting:** Blog adapted for each channel's requirements
4. **Job Queue:** Distribution tasks queued with scheduling
5. **Distribution:** Parallel posting to multiple channels
6. **Monitoring:** Real-time metrics fetching and dashboard updates
7. **Analytics:** Performance tracking and insights generation

### 2.3 Data Flow: Blog to Distribution

The complete workflow:

```
1. User Input Blog URL
   ↓
2. System Scrapes Blog Content (Title, Description, Images, Keywords)
   ↓
3. Content Analysis & Metadata Extraction (Topic, Tone, Hashtags)
   ↓
4. Channel-Specific Content Formatting (local stored in DB)
   ├─ GMB: Business description + service keywords
   ├─ Medium: Full article + cross-promotion
   ├─ Facebook: Engaging snippet + image + call-to-action
   └─ YouTube: Description + tags + thumbnail extraction
   ↓
5. Queue Distribution Jobs (Bull Queue)
   ├─ Scheduling (immediate or scheduled)
   ├─ Rate limiting per channel
   └─ Retry logic on failure
   ↓
6. Execute Distribution (Parallel or Sequential)
   ├─ API calls to each channel
   ├─ Store post IDs & URLs
   └─ Update status in real-time (WebSocket)
   ↓
7. Monitor & Track Performance
   ├─ Fetch engagement metrics every 30 mins
   ├─ Track clicks, views, shares, comments
   ├─ Update dashboard in real-time
   └─ Store analytics in MongoDB
```

---

## 3. CORE FEATURES & FUNCTIONALITY

### 3.1 Feature Hierarchy

**Phase 1: MVP **
- Blog input & content scraping
- Distribution to 4 channels (GMB, Medium, Facebook, YouTube)
- Basic scheduling
- Real-time status updates
- Simple analytics dashboard

**Phase 2: Enhancement **
- Advanced scheduling (optimal posting times)
- AI-powered content optimization
- A/B testing framework
- Advanced analytics & reporting
- Custom channel templates

**Phase 3: Enterprise ** [Out of Scope]
- Multi-user accounts & team management
- Role-based access control (RBAC)
- Custom channel plugins
- API for third-party integrations
- White-label capability

### 3.2 Feature Detailed Specifications

#### 3.2.1 Blog Input & Content Scraping

**User Inputs:**
- Blog URL (required)
- Blog title override (optional)
- Key topics/tags (optional)
- Target audience (optional)
- Call-to-action (optional)

**Scraping Logic:**
- Use Cheerio or Puppeteer to fetch and parse HTML
- Extract: Title, Meta description, Main image, Body text, All images, Keywords from SEO tags
- Handle canonical URLs to avoid duplicates
- Implement caching to avoid re-scraping same URLs
- Error handling for 404s, timeouts, blocked URLs

**Content Validation:**
- Minimum 100 characters of body text required
- At least one image recommended
- Check for language detection
- Flag duplicate posts from same URL

#### 3.2.2 Content Formatting Engine

**Channel Strategies:**

**Google My Business (GMB):**
- Format: Short business update (max 1500 chars)
- Includes: Service keywords, business highlights
- Strategy: Blog title + first 3-4 sentences + CTA

**Medium:**
- Format: Cross-posted article (full or partial)
- Includes: Original title, full body, images, author bio link
- Strategy: Auto-publish truncated version with "read more" link

**Facebook Page:**
- Format: Engaging post (max 500 chars recommended)
- Includes: Headline, key benefit, engagement hooks
- Strategy: Blog title as hook, images, drive sharing

**YouTube:**
- Format: Video description for existing videos
- Includes: Topic overview, timestamps, links
- Strategy: Add blog excerpt to channel description

---

#### 3.2.2.1 Content That Converts: Channel-Specific Best Practices

> **Goal:** Maximize clicks, reviews, and action-taking behavior.

**🏢 Google My Business (GMB) - Best for Local Actions**

| What Works | Why It Works |
|------------|--------------|
| **Offers & Deals** | "Get 20% off your first ride" triggers immediate bookings |
| **Event Posts** | "Kashi Vishwanath darshan packages available" - timely relevance |
| **Questions** | "Planning a Varanasi trip?" - invites engagement |
| **Star Ratings Mention** | "Join 500+ 5-star reviewed travelers" - social proof |
| **Clear CTA Button** | Always use "Book Now", "Call Now", or "Learn More" |

**Content Template:**
```
🚕 [Offer/Hook in first line]

[2-3 sentences about the service/benefit]

📞 Book now: [phone] 
⭐ 500+ happy travelers | 4.9★ rating

[CTA Button: Book Now → yoursite.com/book]
```

**Triggers for Reviews:**
- Post after completed service: "Enjoyed your trip? Share your experience!"
- Mention review count: "Help us reach 1000 reviews!"

---

**📘 Facebook - Best for Engagement & Sharing**

| What Works | Why It Works |
|------------|--------------|
| **Emotional Hooks** | "The sunrise at Ganga Ghat will change your life" |
| **Listicles** | "5 hidden gems in Varanasi only locals know" |
| **User Photos** | Repost customer photos (with permission) |
| **Questions** | "What's your favorite Varanasi memory?" |
| **Controversy/Opinion** | "Why Varanasi is better than Rishikesh for spirituality" |

**Content Template:**
```
[Emotional hook or question - 1 line]

[Story or value in 2-3 short paragraphs]

👉 [Clear CTA: "Book your spiritual journey" or "Read the full guide"]

#Varanasi #KashiTaxi #TravelIndia
```

**Action Triggers:**
- Use action verbs: "Discover", "Experience", "Book", "Explore"
- Create urgency: "Limited monsoon offer", "Only 3 slots left"
- Social proof: "Join 10,000+ happy travelers"

---

**✍️ Medium - Best for Authority & SEO**

| What Works | Why It Works |
|------------|--------------|
| **How-To Guides** | "Complete Guide to Varanasi in 3 Days" - actionable value |
| **Personal Stories** | "What I Learned from 100 Ganga Aartis" - emotional connection |
| **Data/Research** | "We Analyzed 500 Trips: Best Time to Visit Varanasi" |
| **Comparison Posts** | "Train vs Flight vs Taxi: How to Reach Varanasi" |
| **Listicles** | "12 Must-Visit Ghats and Why" |

**Content Template:**
```
# [Compelling Title with Number or Promise]

[Hook paragraph - problem or curiosity]

## What You'll Learn
- Point 1
- Point 2
- Point 3

[Main content with headers, images, bullet points]

---

## Ready to Experience Varanasi?

[Soft CTA with link to booking page]

*Originally published at [kashitaxi.in/blog/...]*
```

**SEO Tip:** Always set `canonicalUrl` to your original blog to avoid duplicate content penalty.

---

**🎬 YouTube - Best for Discovery & Trust**

| What Works | Why It Works |
|------------|--------------|
| **Timestamps in Description** | "0:00 Intro, 2:30 Best Ghats..." - user-friendly |
| **First 2 Lines Matter** | YouTube truncates after 2 lines - put CTA here |
| **Links with Context** | "📍 Book this exact tour: [link]" |
| **Keywords in Description** | "Varanasi taxi service, Kashi tour packages" |
| **Related Content Links** | Link to other videos and blog posts |

**Description Template:**
```
🚕 Book this tour: https://kashitaxi.in/varanasi-tour
📞 WhatsApp: +91-XXXXXXXXXX

[2-3 sentence summary of video]

⏱️ TIMESTAMPS:
0:00 - Introduction
1:30 - Ghat Tour Highlights
5:00 - Hidden Gems
8:00 - How to Book

📖 READ MORE:
- Full Varanasi Guide: [blog link]
- Top 10 Temples: [blog link]

🔔 Subscribe for more Varanasi travel tips!

#Varanasi #TravelIndia #KashiTaxi
```

---

#### 3.2.2.2 Universal CTA Patterns That Convert

| CTA Type | Example | Best For |
|----------|---------|----------|
| **Direct Booking** | "Book Now →" | GMB, Facebook |
| **Learn More** | "Read the full guide" | Medium, YouTube |
| **Social Proof** | "Join 10,000+ travelers" | All channels |
| **Urgency** | "Limited offer - ends Sunday" | Facebook, GMB |
| **Question** | "Ready for your Varanasi adventure?" | Facebook |
| **Soft CTA** | "Explore our packages" | Medium |

---

#### 3.2.3 Scheduling & Distribution

**Scheduling Options:**
1. Immediate: Publish within 1 minute
2. Scheduled: User-selected date/time
3. Recurring: Weekly, bi-weekly, monthly

**Rate Limiting:**
- GMB: 1 post per day max
- Medium: 1 article per 48 hours
- Facebook: 3-5 posts per day
- YouTube: 1-2 descriptions updated per day

#### 3.2.4 Real-Time Status Updates

**WebSocket Events:**
- New blog scraped: `blog:scraped`
- Distribution started: `distribution:started`
- Channel posted: `channel:posted`
- Distribution completed: `distribution:completed`
- Error occurred: `distribution:error`

#### 3.2.5 Analytics & Performance Tracking

**Metrics Tracked:**
- Per Blog: Total reach, total engagements, click-through rate, top channel
- Per Channel: Posts published, average engagement rate, best posting time, audience growth
- Per Content: Views, likes, comments, shares, click-through rate

**Polling Strategy:**
- Every 30 minutes initially
- Decrease to 1x daily after 1 week
- Cache metrics in Redis for dashboard performance

---

## 4. CONTENT MANAGEMENT & DISTRIBUTION

### 4.1 Content Lifecycle

```
DRAFT → SCRAPING → FORMATTED → SCHEDULED → DISTRIBUTING → PUBLISHED → MONITORING → ARCHIVED
```

States:
- DRAFT: Blog URL entered, waiting to scrape
- SCRAPING: Currently fetching content from URL
- FORMATTED: Content extracted, awaiting distribution config
- SCHEDULED: Distribution jobs queued
- DISTRIBUTING: Currently posting to channels
- PUBLISHED: Successfully posted to at least one channel
- MONITORING: Tracking performance metrics
- ARCHIVED: Older content no longer actively monitored

### 4.2 Distribution Management

**Capabilities:**

1. **Pause/Resume:** Stop distribution mid-queue
2. **Selective Channel:** Choose which channels to post to
3. **Edit Before Publish:** Modify formatted content before posting
4. **Retry Failed Posts:** Retry individual channel failures
5. **Delete Distributed:** Remove from specific channels
6. **Reschedule:** Move distribution to different time

---

## 5. MONITORING & ANALYTICS

### 5.1 Dashboard Views

**1. Home Dashboard:**
- Quick stats: Total blogs, Total posts, Avg engagement rate
- Recent distributions (last 7 days)
- Top performing content
- Channel status indicator

**2. Analytics Dashboard:**
- Performance by channel (bar chart)
- Content performance over time (line chart)
- Engagement rate by post (table)
- Top keywords/topics
- Best posting times (heatmap)

**3. Content Manager:**
- List view of all scraped blogs
- Search & filter by date, status, channel
- Bulk actions

**4. Distribution Pipeline:**
- Kanban view: Draft → Formatting → Scheduled → Published → Monitoring
- Queue visualization
- Retry queue
- Schedule calendar

**5. Channel Settings:**
- Connected channel status
- API token management
- Posting limits & rate settings
- Channel-specific templates

### 5.2 Real-Time Monitoring Features

**Live Activity Feed:**
- Real-time events (blog scraped, post published, error)
- Filterable by channel, status, date range

**Performance Alerts:**
- High engagement detection
- Failed distribution alerts
- Slow performance warnings
- Channel error notifications

**Health Monitoring:**
- API response times per channel
- Success rate
- Queue depth
- Failed job count

---

## 6. CHANNEL INTEGRATION DETAILS

### 6.1 Channel Adapter Architecture

The system uses a standardized adapter pattern to make adding new channels simple:

```typescript
interface ChannelAdapter {
  authenticate(credentials): Promise<void>;
  isAuthenticated(): boolean;
  post(content): Promise<PostResult>;
  edit(postId, content): Promise<PostResult>;
  delete(postId): Promise<boolean>;
  getMetrics(postId): Promise<Metrics>;
  getChannelStats(): Promise<ChannelStats>;
  validateContent(content): ValidationResult;
  formatContent(blogContent): FormattedContent;
}
```

### 6.2 Channel Connection Flow

All channels use OAuth 2.0 (except Medium which uses a simple token). The user flow is:

```
1. User clicks "Connect [Channel]" button
   ↓
2. Redirected to platform (Google/Facebook) login & consent screen
   ↓
3. User grants permissions
   ↓
4. Redirected back to app with authorization code
   ↓
5. App exchanges code for access/refresh tokens
   ↓
6. Tokens stored encrypted in MongoDB → Channel connected ✓
```

### 6.3 Individual Channel Specifications

#### 6.3.1 Google My Business (GMB)

| Property | Details |
|----------|---------|
| **Auth Type** | OAuth 2.0 (Google) |
| **Setup Required** | Google Cloud Project → Enable Business Profile API → Create OAuth credentials |
| **Scopes** | `https://www.googleapis.com/auth/business.manage` |
| **Token Expiry** | 1 hour (auto-refresh with refresh token) |
| **Content Limits** | Max 1500 chars, 1 image recommended |
| **Metrics** | Impressions, clicks, calls, direction requests |
| **Rate Limits** | 1 post/day per location |

**Environment Variables:**
```env
GOOGLE_CLIENT_ID=xxx.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-xxx
GOOGLE_REDIRECT_URI=http://localhost:3000/api/v1/channels/gmb/callback
```

#### 6.3.2 Facebook Pages

| Property | Details |
|----------|---------|
| **Auth Type** | OAuth 2.0 (Facebook) |
| **Setup Required** | Meta Developer Portal → Create App → Add Facebook Login product |
| **Permissions** | `pages_manage_posts`, `pages_read_engagement`, `pages_show_list` |
| **Token Expiry** | Page tokens don't expire |
| **Content Limits** | Recommend <500 chars, link + image optional |
| **Metrics** | Likes, comments, shares, reach, impressions |
| **Rate Limits** | 3-5 posts/day recommended |

**Environment Variables:**
```env
FACEBOOK_APP_ID=123456789
FACEBOOK_APP_SECRET=abc123...
FACEBOOK_REDIRECT_URI=http://localhost:3000/api/v1/channels/facebook/callback
```

#### 6.3.3 Medium

| Property | Details |
|----------|---------|
| **Auth Type** | Integration Token (user-generated) |
| **Setup Required** | User goes to medium.com/me/settings → Generate integration token → Paste in app |
| **Token Expiry** | Never |
| **Content Limits** | Full article, max 5 tags |
| **Metrics** | ❌ Not available via API |
| **Rate Limits** | 1 article/48 hours recommended |

> **Note:** No OAuth flow needed. User manually copies token from Medium settings and pastes into the app.

#### 6.3.4 YouTube

| Property | Details |
|----------|---------|
| **Auth Type** | OAuth 2.0 (Google - same project as GMB) |
| **Setup Required** | Enable YouTube Data API v3 in Google Cloud |
| **Scopes** | `https://www.googleapis.com/auth/youtube.force-ssl` |
| **Token Expiry** | 1 hour (auto-refresh) |
| **Use Case** | Update channel/video descriptions with blog content |
| **Metrics** | Subscribers, views, video count |
| **Rate Limits** | 10,000 quota units/day |

**Environment Variables:**
```env
# Reuses Google OAuth credentials
YOUTUBE_REDIRECT_URI=http://localhost:3000/api/v1/channels/youtube/callback
```

### 6.4 Token Management

- **Storage:** Encrypted in MongoDB `channels` collection using AES-256
- **Auto-refresh:** For Google APIs, refresh tokens before expiry
- **Revocation:** User can disconnect channel anytime, tokens deleted from DB

### 6.5 Adding New Channels (Future Expansion)

**Template for New Channel:**
1. Create adapter implementing ChannelAdapter interface
2. Register in AdapterFactory
3. Add authentication UI
4. Add content formatting rules
5. Implement metrics fetching
6. Add to channel list
7. Test with mock API responses

---

## 7. DATABASE SCHEMA DESIGN

### 7.1 Collections Overview

```
Collections:
├── channels
├── blogs
├── distributions
├── distributionJobs
├── analyticsSnapshots
├── templates
└── systemConfig
```

> **Note:** Single-user mode - no authentication required. Default settings stored in `systemConfig`.

### 7.2 Key Collections

**SystemConfig Collection:**
- Default timezone and preferences
- Global rate limit settings
- Feature flags
- App version and settings

**Channels Collection:**
- Channel name (gmb, medium, facebook, youtube)
- Account info and credentials (encrypted)
- Connection settings (OAuth tokens, refresh tokens)
- Statistics (total posts, success rate)
- Error tracking (last error, error count)
- Status (connected, disconnected, error)

**Blogs Collection:**
- URL (unique)
- Title, description, body text
- Images with metadata (url, alt, dimensions)
- SEO metadata (keywords, author, published date)
- Status tracking (draft, scraped, formatted, distributed)
- Tags and category
- Scrape timestamp

**Distributions Collection:**
- Blog reference
- Status tracking (pending, in_progress, completed, partial, failed)
- Channel configuration per distribution (enabled channels, custom content)
- Scheduling information (type, date/time, timezone)
- Performance metrics (total reach, total engagement)
- Timestamps (created, started, completed)

**DistributionJobs Collection:**
- Distribution and blog references
- Channel information (name, account ID)
- Status (queued, processing, success, failed, cancelled)
- Formatted content (title, body, images, hashtags, CTA)
- Scheduling details (scheduled time, actual post time)
- Result information (external post ID, URL, permalink)
- Retry tracking (attempt count, last error, next retry)

**AnalyticsSnapshots Collection:**
- Blog and job references
- Channel information
- Metrics (views, likes, comments, shares, clicks)
- Calculated metrics (CTR, engagement rate)
- Snapshot timestamp
- Polling frequency (active, daily, archived)

---

## 8. API SPECIFICATIONS

### 8.1 System Endpoints

```
GET /api/v1/health - Health check
GET /api/v1/config - Get system configuration
PUT /api/v1/config - Update system configuration
```

> **Note:** No authentication endpoints required (single-user mode).

### 8.2 Blog Management Endpoints

```
POST /api/v1/blogs - Scrape and store blog
GET /api/v1/blogs - List all blogs
GET /api/v1/blogs/:blogId - Get single blog
PUT /api/v1/blogs/:blogId - Update blog
DELETE /api/v1/blogs/:blogId - Soft delete blog
```

### 8.3 Distribution Endpoints

```
POST /api/v1/distributions - Create distribution
GET /api/v1/distributions - List distributions
GET /api/v1/distributions/:distributionId - Get details
PUT /api/v1/distributions/:distributionId - Update
POST /api/v1/distributions/:distributionId/retry - Retry failed
DELETE /api/v1/distributions/:distributionId - Cancel
POST /api/v1/distributions/:distributionId/pause - Pause
POST /api/v1/distributions/:distributionId/resume - Resume
```

### 8.4 Channel Management Endpoints

```
GET /api/v1/channels - List all connected channels
POST /api/v1/channels/:channelName/connect - Connect channel
DELETE /api/v1/channels/:channelName - Disconnect
PUT /api/v1/channels/:channelName/settings - Update settings
POST /api/v1/channels/:channelName/sync - Manual sync
GET /api/v1/channels/:channelName/stats - Get statistics
```

### 8.5 Analytics Endpoints

```
GET /api/v1/analytics/dashboard - Dashboard summary
GET /api/v1/analytics/blog/:blogId - Blog analytics
GET /api/v1/analytics/channel/:channelName - Channel analytics
GET /api/v1/analytics/export - Export report
```

### 8.6 Real-Time WebSocket Events

```
Connection: ws://api.example.com/socket.io

Events:
- distribution:started
- channel:posted
- channel:failed
- analytics:updated
- distribution:completed
- error:occurred
```

---

## 9. USER INTERFACE & DESIGN

### 9.1 Design System

**Theme:** Light & Aquatic - Clean, fresh, professional

**Color Palette:**
- **Primary:** Ocean Teal `#0891B2` (cyan-600)
- **Primary Light:** `#06B6D4` (cyan-500) - hover states
- **Primary Dark:** `#0E7490` (cyan-700) - active states
- **Secondary:** Sea Green `#14B8A6` (teal-500)
- **Accent:** Coral `#F97316` (orange-500) - CTAs, alerts
- **Background:** White `#FFFFFF` / Soft Gray `#F8FAFC` (slate-50)
- **Surface:** White `#FFFFFF` with subtle shadow
- **Text Primary:** Slate `#1E293B` (slate-800)
- **Text Secondary:** `#64748B` (slate-500)
- **Text Muted:** `#94A3B8` (slate-400)
- **Success:** `#10B981` (emerald-500)
- **Warning:** `#F59E0B` (amber-500)
- **Error:** `#EF4444` (red-500)
- **Border:** `#E2E8F0` (slate-200)

**Typography:**
- Font Family: Inter, system-ui, sans-serif
- Headings: Semibold (600)
- Body: Regular (400)
- Labels: Medium (500)

**Spacing & Sizing:**
- Border Radius: `rounded-2xl` (16px) for cards, `rounded-xl` (12px) for buttons/inputs
- Card Padding: 24px (p-6)
- Card Gap: 24px (gap-6)
- Shadow: `shadow-sm` default, `shadow-md` on hover

**Component Patterns:**
- **Cards:** White background, 1px slate-200 border, rounded-2xl, soft shadow
- **Buttons:** Rounded-xl, teal/cyan gradient for primary actions
- **Inputs:** Rounded-lg, slate-200 border, focus:ring-cyan-500
- **Tables:** Alternating row backgrounds (white/slate-50)
- **Status Badges:** Pill-shaped (rounded-full), semantic colors

### 9.2 Key Page Designs

> **Design Philosophy:** Card-based composable layouts. All components are large, rounded rectangles with consistent spacing. Clean visual hierarchy with plenty of whitespace.

**Dashboard (Home Page):**
```
┌─────────────────────────────────────────────────────────────┐
│  HEADER: "Content Pipeline" + Quick Add Button              │
├─────────────┬─────────────┬─────────────┬─────────────────────┤
│  STAT CARD  │  STAT CARD  │  STAT CARD  │  STAT CARD        │
│  Total      │  Published  │  Avg        │  Total            │
│  Blogs      │  Posts      │  Engagement │  Reach            │
│  (large #)  │  (large #)  │  (% + trend)│  (formatted #)    │
├─────────────┴─────────────┴─────────────┴─────────────────────┤
│                                                             │
│  RECENT DISTRIBUTIONS CARD (full width, rounded-2xl)        │
│  ┌─────────────────────────────────────────────────────┐    │
│  │ Blog Title | Channels (icons) | Status | Time      │    │
│  │ Blog Title | Channels (icons) | Status | Time      │    │
│  │ Blog Title | Channels (icons) | Status | Time      │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
├──────────────────────────┬──────────────────────────────────┤
│  CHANNEL HEALTH CARD     │  TOP PERFORMING CARD             │
│  ┌────┐ ┌────┐ ┌────┐   │  1. Blog title - 12.5k reach     │
│  │GMB │ │FB  │ │MED │   │  2. Blog title - 8.2k reach      │
│  │ ✓  │ │ ✓  │ │ !  │   │  3. Blog title - 5.1k reach      │
│  └────┘ └────┘ └────┘   │                                  │
└──────────────────────────┴──────────────────────────────────┘
```

**Content Manager:**
```
┌─────────────────────────────────────────────────────────────┐
│  HEADER: "Content Library" + [+ Add Blog] Button            │
│  Search Bar (full width, rounded-xl) | Filters Dropdown     │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  BLOG CARD (rounded-2xl, white bg, shadow-sm)       │    │
│  │  ┌────────┐  Title of the Blog Post                 │    │
│  │  │ Thumb  │  kashitaxi.in/blog/varanasi-guide       │    │
│  │  │ Image  │  Status: Published  |  4 channels       │    │
│  │  └────────┘  Created: 2 days ago | Reach: 5.2k     │    │
│  │              [Edit] [Redistribute] [View Analytics] │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  BLOG CARD                                          │    │
│  │  ...                                                │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  Pagination: [< Prev] [1] [2] [3] [Next >]                 │
└─────────────────────────────────────────────────────────────┘
```

**Add New Blog (Modal/Page):**
```
┌─────────────────────────────────────────────────────────────┐
│  HEADER: "Add New Blog"                          [X Close]  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  URL INPUT CARD (rounded-2xl)                       │    │
│  │  Enter Blog URL:                                    │    │
│  │  [ https://kashitaxi.in/blog/...          ] [Scrape]│    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  PREVIEW CARD (appears after scrape)                │    │
│  │  ┌──────────┐  Title: Varanasi Travel Guide         │    │
│  │  │  Main    │  Description: Complete guide to...    │    │
│  │  │  Image   │  Keywords: varanasi, travel, taxi     │    │
│  │  └──────────┘  Images found: 5                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  CHANNEL SELECTION CARD                             │    │
│  │  ☑ GMB   ☑ Facebook   ☑ Medium   ☐ YouTube        │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  SCHEDULING CARD                                    │    │
│  │  ○ Immediate   ● Scheduled   ○ Recurring           │    │
│  │  Date: [Nov 28, 2025]  Time: [10:00 AM]            │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│                    [Cancel]  [Distribute Now →]             │
└─────────────────────────────────────────────────────────────┘
```

**Distribution Pipeline (Kanban):**
```
┌─────────────────────────────────────────────────────────────┐
│  HEADER: "Distribution Pipeline"              [+ Add Blog]  │
├─────────────┬─────────────┬─────────────┬─────────────────────┤
│  DRAFT (2)  │ QUEUED (5)  │ ACTIVE (1)  │ PUBLISHED (24)    │
│  ┌───────┐  │  ┌───────┐  │  ┌───────┐  │  ┌───────┐        │
│  │ Card  │  │  │ Card  │  │  │ Card  │  │  │ Card  │        │
│  │ Blog  │  │  │ Blog  │  │  │ Blog  │  │  │ Blog  │        │
│  │ Title │  │  │ Title │  │  │ Title │  │  │ Title │        │
│  │ ──────│  │  │ ──────│  │  │ ──────│  │  │ ──────│        │
│  │ 2/4 ch│  │  │ 4/4 ch│  │  │ ▓▓▓░░ │  │  │ ✓ 4/4 │        │
│  └───────┘  │  └───────┘  │  │ 60%   │  │  └───────┘        │
│  ┌───────┐  │  ┌───────┐  │  └───────┘  │  ┌───────┐        │
│  │ Card  │  │  │ Card  │  │             │  │ Card  │        │
│  └───────┘  │  └───────┘  │             │  └───────┘        │
└─────────────┴─────────────┴─────────────┴─────────────────────┘
```

**Analytics Dashboard:**
```
┌─────────────────────────────────────────────────────────────┐
│  HEADER: "Analytics"     Date Range: [Last 7 days ▼]       │
├─────────────┬─────────────┬─────────────┬─────────────────────┤
│  KPI CARD   │  KPI CARD   │  KPI CARD   │  KPI CARD         │
│  Total      │  Total      │  Avg CTR    │  Best             │
│  Reach      │  Engagement │             │  Channel          │
│  125.4K     │  8,234      │  3.2%       │  Facebook         │
│  ↑ 12%      │  ↑ 8%       │  ↓ 0.5%    │  45% of reach     │
├─────────────┴─────────────┴─────────────┴─────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  PERFORMANCE CHART CARD (rounded-2xl, full width)   │    │
│  │  [Line chart: Engagement over time]                 │    │
│  │  ═══════════════════════════════════════════        │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
├──────────────────────────┬──────────────────────────────────┤
│  CHANNEL BREAKDOWN CARD  │  TOP CONTENT CARD               │
│  [Bar chart by channel]  │  Leaderboard list               │
│  ████████ FB    45%      │  1. Blog Title - 12.5K         │
│  ██████   GMB   32%      │  2. Blog Title - 8.2K          │
│  ████     MED   18%      │  3. Blog Title - 5.1K          │
│  ██       YT     5%      │  [View All →]                   │
└──────────────────────────┴──────────────────────────────────┘
```

**Channel Management:**
```
┌─────────────────────────────────────────────────────────────┐
│  HEADER: "Connected Channels"                               │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  CHANNEL CARD (rounded-2xl)                 [GMB]   │    │
│  │  Google My Business                                 │    │
│  │  ───────────────────────────────────────────────    │    │
│  │  Status: ● Connected     Posts: 45    Success: 98% │    │
│  │  Account: KashiTaxi Varanasi                        │    │
│  │  Last sync: 2 hours ago                             │    │
│  │                          [Sync Now] [Disconnect]    │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  CHANNEL CARD                               [FB]    │    │
│  │  Facebook Page                                      │    │
│  │  ───────────────────────────────────────────────    │    │
│  │  Status: ● Connected     Posts: 89    Success: 100%│    │
│  │  ...                                                │    │
│  └─────────────────────────────────────────────────────┘    │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐    │
│  │  + CONNECT NEW CHANNEL (dashed border)              │    │
│  │  Click to add Instagram, LinkedIn, Twitter...       │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

## 10. SECURITY & COMPLIANCE

### 10.1 Authentication

> **Single-User Mode:** No login required. The application runs with a default user context.

- **No user authentication** - Direct access to dashboard
- **OAuth 2.0** for external channel connections only (GMB, Facebook, Medium, YouTube)
- **Session-less** - No JWT tokens for app access
- **Channel tokens stored encrypted** in MongoDB

### 10.2 Data Security

- **AES-256 encryption** for storing API tokens
- **HTTPS only** - SSL/TLS certificates
- **CORS policy** - Allow only trusted domains
- **Rate limiting** - 100 requests/minute per user
- **Input validation** - Sanitize with joi/zod
- **MongoDB injection prevention** - Schema validation

### 10.3 API Security

- **Request signing** - HMAC-SHA256 for webhook verification
- **API versioning** - `/api/v1/`
- **Input sanitization** - Prevent injection attacks
- **Error handling** - Generic error messages, detailed logs server-side

---

## 11. DEPLOYMENT & OPERATIONS

### 11.1 Infrastructure

**Development:**
```bash
# Backend
cd api && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

**Production:**
- **Deployment:** GitHub Actions (already configured in project)
- **Backend:** Local server via GitHub Actions auto-deploy
- **Frontend:** Static export, deployed via GitHub Actions
- **Database:** MongoDB Atlas
- **Cache:** Redis (for job queue)
- **Monitoring:** Console logging + error alerts

### 11.2 Performance Targets

- **API response time:** < 200ms (p95)
- **Page load time:** < 2s (Lighthouse > 80)
- **Database query time:** < 50ms (p95)
- **Uptime:** 99.5% SLA

### 11.3 Monitoring & Alerts

**Metrics:**
- API error rate (alert if > 1%)
- Queue depth (alert if > 1000 jobs)
- Failed distributions (alert if > 5%)
- Database connection pool (alert if > 80%)
- Memory usage (alert if > 80%)

**Logging:**
- Centralized logging with timestamps
- Log levels: DEBUG, INFO, WARN, ERROR
- Sensitive data redaction
- 90-day retention

---

## 12. DEVELOPMENT ROADMAP

### Phase 1: MVP

**Features:**
- Blog scraping & content extraction
- 4-channel distribution (GMB, Medium, Facebook, YouTube)
- Basic scheduling (immediate, scheduled, recurring)
- Dashboard with real-time updates
- Analytics tracking
- Channel connection (OAuth)
- Single-user mode (no login required)

**Deliverables:**
- Working web app
- GitHub Actions CI/CD
- User documentation

### Phase 2: Enhancement 

**Features:**
- AI-powered content optimization
- Optimal posting time recommendations
- A/B testing framework
- Advanced analytics & reports
- Custom channel templates
- Bulk operations

**Deliverables:**
- AI integration
- Advanced UI
- Extended analytics

### Phase 3: Enterprise 

**Features:**
- Custom channel plugins (API)
- White-label capability
- Team collaboration features
- Advanced RBAC
- API for third-party access
- Performance optimization
- Support for 100K+ daily posts

**Deliverables:**
- Plugin marketplace
- Enterprise contracts
- Advanced API
- Scale infrastructure

---

## IMPLEMENTATION GUIDELINES FOR DEVELOPERS

### Coding Standards

**TypeScript Everywhere:**
- Strict mode enabled
- No implicit `any`
- Interfaces for data structures
- Enums for constants

**File Structure:**
```
src/
├── api/
│   ├── routes/
│   ├── controllers/
│   ├── services/
│   ├── middlewares/
│   └── utils/
├── db/
│   ├── models/
│   ├── migrations/
│   └── seeds/
├── jobs/
│   ├── queues/
│   └── workers/
├── adapters/
│   ├── ChannelAdapter.ts
│   ├── GMBAdapter.ts
│   ├── MediumAdapter.ts
│   ├── FacebookAdapter.ts
│   └── YouTubeAdapter.ts
├── frontend/
│   ├── components/
│   ├── pages/
│   ├── hooks/
│   ├── services/
│   └── styles/
└── config/
```

### Testing Strategy

- **Unit tests:** Jest for services & utilities (80%+ coverage)
- **Integration tests:** For API routes and database operations
- **E2E tests:** Playwright for critical user flows
- **Load testing:** k6 for performance benchmarks

### Git Workflow

- Feature branches: `feature/channel-instagram`
- Bug fixes: `fix/queue-retry-logic`
- Release branches: `release/v1.0.0`
- Pull request reviews: 1 approval before merge

---

## CONCLUSION

This requirements document provides a complete blueprint for building a scalable, extensible content distribution pipeline. The system is designed to be modular, allowing easy addition of new channels without architectural changes. The three-phase development roadmap allows for iterative improvements while maintaining a strong MVP in Phase 1.

**Key Success Factors:**
1. **Extensible channel adapter pattern** - Make adding new channels trivial
2. **Robust job queue** - Ensure reliability in distribution
3. **Real-time monitoring** - Give users visibility into content performance
4. **Scalable architecture** - Support future growth
5. **User-friendly interface** - Make content distribution accessible

**Questions for Stakeholder Review:**
1. Are there additional channels to support initially?
2. What's the priority: speed to MVP vs. feature completeness?
3. Do we need white-label capability in Phase 1 or Phase 3?
4. What's the expected user base size?
5. Are there compliance requirements for specific markets?

---

**Document Version:** 1.0  
**Last Updated:** November 27, 2025  
**Status:** Ready for Development