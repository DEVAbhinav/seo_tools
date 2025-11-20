# Keyword Planner & SEO Difficulty Platform

**Version:** 1.0  
**Date:** 2025-10-24  
**Owner:** Vista Labs (SEO Tools)  
**Scope:** Internal prototype requiring Google Ads API Basic Access

## Table of Contents
1. Executive Summary  
2. Goals & Non-Goals  
3. High-Level Architecture  
4. Component Breakdown  
5. Data Models  
6. Request / Processing Flow  
7. External Integrations  
8. Configuration & Environment  
9. Error Handling & Resilience  
10. Security & Compliance  
11. Performance & Scalability  
12. Observability & Logging  
13. Testing Strategy  
14. Deployment & Operations  
15. Risks & Mitigations  
16. Future Roadmap  
17. Approval Justification (Google Ads Basic Access)  
18. Appendix (Scripts & Utilities)

---
## 1. Executive Summary
The Keyword Planner platform enables internal users to generate keyword ideas (Google Ads Keyword Plan endpoint) and enrich them with a custom SERP Difficulty Score. It streamlines research, prioritization, and internal planning without campaign creation features.

---
## 2. Goals & Non-Goals
**Goals**
- Rapid keyword ideation (volume, competition, bid metrics).
- Augment with a proprietary difficulty heuristic sourced from SERP analysis.
- Provide clean modular architecture (API routes, services, storage abstraction).
- Prepare for persistence & historical trend tracking (DBaaS integration).

**Non-Goals (Current Phase)**
- Public user access or multi-tenant billing UI.
- Automated campaign / bid management.
- Large-scale reporting ingestion.
- External resale or redistribution of Google Ads data.

---
## 3. High-Level Architecture
```
Browser
  └── Next.js UI (Form + Table)
        └── /api/keyword-research (Route)
              ├── googleAds service (generate ideas)
              ├── difficulty service (SERP scrape + heuristic)
              ├── (future) DBaaS persistence
              └── response JSON
```
Layers:
- **Presentation:** Next.js components
- **API Orchestration:** Next.js route handlers (server) 
- **Services:** googleAds, keywordDifficulty, dbaas-client
- **Storage (Optional):** MongoDB DBaaS via REST wrapper
- **Diagnostics:** OAuth & account validation scripts

---
## 4. Component Breakdown
| Component | Path | Responsibility |
|-----------|------|----------------|
| UI Root | `app/page.tsx` | Display form, results table |
| Form | `components/KeywordSearchForm.tsx` | Input collection & validation (client) |
| Results Table | `components/KeywordResultsTable.tsx` | Sorting, difficulty labeling |
| Google Ads Service | `lib/googleAds.ts` | OAuth token, version fallback, idea generation |
| Difficulty Service | `lib/keywordDifficulty.ts` | SERP scraping & scoring (Puppeteer) |
| DBaaS Client | `lib/dbaas-client.ts` | REST wrapper for Mongo-like operations |
| API Route | `app/api/keyword-research/route.ts` | Input validation, service orchestration |
| OAuth Auth Script | `scripts/google-ads-auth.js` | Interactive refresh token generation |
| Diagnostics | `scripts/google-ads-diagnose.js` | Token & accessible customers checks |
| Identification | `scripts/google-ads-identify.js` | Classify account types (manager vs normal) |

---
## 5. Data Models
### KeywordIdeaResult
```ts
interface KeywordIdeaResult {
  keyword: string;
  googleMetrics: {
    avgMonthlySearches: number | null;
    competition: 'LOW' | 'MEDIUM' | 'HIGH' | 'UNKNOWN';
    competitionIndex: number | null;
    lowTopOfPageBidMicros: number | null;
    highTopOfPageBidMicros: number | null;
  };
  difficulty: {
    score: number | null;
    serpFeatures: string[];
    breakdown?: Record<string, number>;
    notes?: string;
  };
}
```
### API Response
```json
{
  "seedKeyword": "taxi booking delhi",
  "generatedAt": "2025-10-24T08:00:00.000Z",
  "results": [ KeywordIdeaResult... ],
  "meta": {
    "languageConstant": "languageConstants/1000",
    "geoTargetConstants": ["geoTargetConstants/1023191"],
    "maxResults": 10,
    "includeSerpAnalysis": true
  }
}
```
### Potential Persistence Document (Future)
```json
{
  "seedKeyword": "...",
  "keyword": "...",
  "googleMetrics": { ... },
  "difficulty": { ... },
  "generatedAt": "ISODate",
  "geo": "geoTargetConstants/1023191",
  "language": "languageConstants/1000",
  "tenantId": "bbrkakfdjr8q"
}
```

---
## 6. Request / Processing Flow
1. User submits form.  
2. `/api/keyword-research` receives POST JSON.  
3. Zod validation (formats and defaults).  
4. Google Ads: `generateKeywordIdeas` (version fallback: v19→v18→v17→v16).  
5. Difficulty enrichment (bounded by `KEYWORD_DIFFICULTY_MAX_RESULTS`).  
6. Response assembled; UI updates table.  
7. (Future) Save to DBaaS for historical tracking.  

---
## 7. External Integrations
| Integration | Purpose | Method |
|-------------|---------|--------|
| Google Ads API | Keyword ideas | REST + OAuth2 refresh token |
| SERP (Public Web) | Difficulty scoring | Puppeteer headless page fetch |
| DBaaS (Vista Labs) | Structured persistence | REST wrapper (multi-tenant) |

---
## 8. Configuration & Environment
Critical Variables:  
```
GOOGLE_ADS_CLIENT_ID
GOOGLE_ADS_CLIENT_SECRET
GOOGLE_ADS_REFRESH_TOKEN
GOOGLE_ADS_DEVELOPER_TOKEN
GOOGLE_ADS_CUSTOMER_ID        # child account (digits only)
GOOGLE_ADS_LOGIN_CUSTOMER_ID  # manager account (optional)
KEYWORD_DIFFICULTY_MAX_RESULTS
SERP_FETCH_TIMEOUT_MS
DBAAS_API_URL / DBAAS_API_KEY / DBAAS_SUBDOMAIN / USE_SUBDOMAIN_ROUTING
```
All secrets remain server-side; no exposure in client bundle.

---
## 9. Error Handling & Resilience
| Scenario | Handling |
|----------|----------|
| Missing env var | Immediate throw with remediation hint |
| 403 Permission | Checklist in error message (token approval, account access) |
| 404 Version | Automatic fallback to older Ads API version |
| Non-JSON Ads response | Truncated HTML snippet surfaced |
| SERP timeout | Difficulty notes; result preserved without score |
| Validation error | 400 JSON with `message` |

Retry Strategy (Future): simple exponential backoff for transient 5xx or quota.

---
## 10. Security & Compliance
- OAuth refresh token stored server-side only.
- HTTPS assumed in all endpoints.  
- Least-privilege principle: Only adwords scope used.  
- No personal data or PII collected.  
- Will not redistribute raw Google Ads data publicly.  
- DBaaS keyed by tenant; supports isolation if multi-tenant growth occurs.

---
## 11. Performance & Scalability
Current Bottlenecks:
- Puppeteer startup & sequential SERP checks.
- Lack of keyword idea caching.

Optimizations (Planned):
- Persistent browser instance reuse.  
- LRU or Redis cache for identical seed queries.  
- Async enrichment (return base ideas first, stream difficulty later).  
- Indexing stored research documents for fast lookup.

Target request time (10 keywords + difficulty): 2–5 seconds.

---
## 12. Observability & Logging
Current: Console logging of errors.  
Planned: Structured logs (JSON), correlation ID, health endpoint.  
Long-term: OpenTelemetry for tracing (API route span + external calls).

---
## 13. Testing Strategy
| Test Type | Focus |
|-----------|-------|
| Unit | googleAds version fallback & error parsing |
| Unit | keywordDifficulty scoring with mock HTML |
| Integration | /api/keyword-research end-to-end (mock Ads + SERP) |
| Security | Ensure secrets not in client bundle (grep build artifacts) |
| Regression | Caching & concurrency edge cases |

---
## 14. Deployment & Operations
- Next.js (Node runtime).  
- Environment variables injected at deploy time.  
- Puppeteer may require custom buildpack / binary path (via `PUPPETEER_EXECUTABLE_PATH`) depending on host.
- Rolling restart safe; stateless except ephemeral caches (future).

---
## 15. Risks & Mitigations
| Risk | Impact | Mitigation |
|------|--------|------------|
| Developer token stuck in Test | Feature unusable | Submit Basic Access justification (see Section 17) |
| High latency SERP | User frustration | Limit analysis count; async pipeline |
| Rate limits (Ads) | Errors | Implement backoff + caching |
| Token leakage | Security breach | Server-only env, rotate if suspected |
| Feature drift without tests | Regressions | Add test harness early |

---
## 16. Future Roadmap
**Short-Term**: Health endpoint, caching, structured logging.  
**Mid-Term**: DB persistence, historical charts, keyword tagging, sharing links.  
**Long-Term**: Campaign creation, multi-tenant user management, streaming updates.

---
## 17. Google Ads Basic Access Justification
We require Basic Access to move beyond Test so keyword planning endpoints (generate ideas) respond consistently. Internal-only usage, modest volume (≤400 calls/day), no resale, secure handling of OAuth and developer token, and clear business need (content planning + difficulty scoring). Data is retained privately; no public redistribution.

**Key Points**:
- Internal research workflow only.
- Secure OAuth & environment isolation.
- Limited scope endpoints (planning, metrics).  
- Transparent usage estimates & compliance.

---
## 18. Appendix (Scripts & Utilities)
| Script | Purpose |
|--------|---------|
| `google-ads-auth.js` | Generate refresh token via local redirect (port 5173) |
| `google-ads-diagnose.js` | Access token + accessible customers + permission checklist |
| `google-ads-identify.js` | Attempts classification manager vs normal accounts |
| (Planned) `google-ads-health` | API route to surface live status JSON |

**Version Fallback Logic**: Attempts Ads API versions in order: v19 → v18 → v17 → v16; surfaces aggregated error if all fail.

**Difficulty Heuristic (High-Level)**:
- Extract SERP features (featured snippet, ads presence, local pack, etc.).
- Assign weighted sub-scores (featurePresence, authoritySignals, volatility, intentClarity).
- Combine into unified `score` (0–100 scale); categorize Easy / Moderate / Hard.

---
## Conversion to PDF (Optional)
Use `pandoc` or VSCode export:
```bash
pandoc docs/KEYWORD_PLANNER_DESIGN.md -o keyword_planner_design.pdf
```
For GitHub styling: ensure headings remain semantic; tables render properly.

---
## Change Log
| Date | Change |
|------|--------|
| 2025-10-24 | Initial design doc created |

---
## Approval & Sign-Off
- Product Lead: _pending_
- Engineering Lead: _pending_
- Security Review: _not required (internal only)_

---
*End of Document*
