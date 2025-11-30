import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

export const api = axios.create({
  baseURL: `${API_URL}/api/v1`,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Types
export interface Blog {
  _id: string;
  url: string;
  title: string;
  excerpt?: string;
  featuredImage?: string;
  content?: {
    raw: string;
    markdown: string;
    structured: {
      headings: string[];
      paragraphs: string[];
      images: string[];
    };
  };
  status: 'draft' | 'scraping' | 'scraped' | 'ready' | 'distributed' | 'archived' | 'error';
  scrapedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Channel {
  _id: string;
  name: 'gmb' | 'facebook' | 'medium' | 'youtube';
  displayName: string;
  status: 'connected' | 'disconnected' | 'error';
  config: Record<string, any>;
  stats?: {
    totalPosts: number;
    lastPostAt?: Date;
    successRate: number;
  };
}

export interface Distribution {
  _id: string;
  blog: Blog | string;
  channels: string[];
  status: 'pending' | 'processing' | 'completed' | 'partial' | 'failed';
  schedule?: {
    type: 'immediate' | 'scheduled';
    scheduledFor?: Date;
  };
  jobs: DistributionJob[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DistributionJob {
  _id: string;
  distribution: string;
  blog: string;
  channel: string;
  status: 'pending' | 'processing' | 'success' | 'failed';
  transformedContent?: Record<string, any>;
  result?: {
    externalId?: string;
    url?: string;
    error?: string;
  };
  attempts: number;
  postedAt?: Date;
}

export interface DashboardData {
  overview: {
    totalBlogs: number;
    totalDistributions: number;
    totalPosts: number;
    successRate: number;
  };
  metrics: {
    totalReach: number;
    totalEngagement: number;
    totalClicks: number;
  };
  recentDistributions: Distribution[];
  channelStats: Record<string, any>;
  topContent: any[];
}

// API functions
export const blogApi = {
  getAll: () => api.get<{ blogs: Blog[], total: number }>('/blogs')
    .then(r => r.data.blogs || []),
  getById: (id: string) => api.get<Blog>(`/blogs/${id}`).then(r => r.data),
  create: (url: string) => api.post<Blog>('/blogs', { url }).then(r => r.data),
  scrape: (id: string) => api.post<Blog>(`/blogs/${id}/scrape`).then(r => r.data),
  delete: (id: string) => api.delete(`/blogs/${id}`).then(r => r.data),
  updateStatus: (id: string, status: Blog['status']) =>
    api.patch<Blog>(`/blogs/${id}`, { status }).then(r => r.data),
};

export const channelApi = {
  getAll: () => api.get<Channel[]>('/channels').then(r => r.data),
  connect: (name: string) => api.get(`/channels/${name}/connect`).then(r => r.data),
  disconnect: (name: string) => api.post(`/channels/${name}/disconnect`).then(r => r.data),
  getStats: (name: string) => api.get(`/channels/${name}/stats`).then(r => r.data),
};

export const distributionApi = {
  getAll: (status?: string) => {
    const params = status ? { status } : {};
    return api.get<{ distributions: Distribution[], total: number }>('/distributions', { params })
      .then(r => r.data.distributions || []);
  },
  getById: (id: string) => api.get<Distribution>(`/distributions/${id}`).then(r => r.data),
  create: (blogId: string, channels: string[], schedule?: any) =>
    api.post<Distribution>('/distributions', { blogId, channels, schedule }).then(r => r.data),
  retry: (id: string) => api.post<Distribution>(`/distributions/${id}/retry`).then(r => r.data),
  cancel: (id: string) => api.post(`/distributions/${id}/cancel`).then(r => r.data),
};

export const analyticsApi = {
  getDashboard: () => api.get<DashboardData>('/analytics/dashboard').then(r => r.data),
  getBlogAnalytics: (blogId: string, days?: number) =>
    api.get(`/analytics/blog/${blogId}`, { params: { days } }).then(r => r.data),
  getChannelAnalytics: (channel: string, days?: number) =>
    api.get(`/analytics/channel/${channel}`, { params: { days } }).then(r => r.data),
};

export const systemApi = {
  getHealth: () => api.get('/health').then(r => r.data),
  getConfig: () => api.get('/config').then(r => r.data),
  updateConfig: (config: any) => api.put('/config', config).then(r => r.data),
};

// SEO Tools APIs (from consolidated backend on port 4000)
export const seoApi = {
  // Keyword Research
  keywordResearch: (params: {
    seedKeyword: string;
    geoTargetConstant?: string;
    languageConstant?: string;
    maxResults?: number;
    includeSerpAnalysis?: boolean;
  }) => axios.post(`${API_URL}/api/keyword-research`, params).then(r => r.data),

  // Domains
  getDomains: () => axios.get(`${API_URL}/api/domains`).then(r => r.data),
  addDomain: (data: { domain: string; gscPropertyUrl?: string }) =>
    axios.post(`${API_URL}/api/domains`, data).then(r => r.data),
  deleteDomain: (id: string) => axios.delete(`${API_URL}/api/domains/${id}`).then(r => r.data),

  // Rankings
  getRankings: (params?: { domainId?: string; limit?: number }) =>
    axios.get(`${API_URL}/api/rankings`, { params }).then(r => r.data),
  checkRank: (keywordId: string) =>
    axios.post(`${API_URL}/api/rankings/${keywordId}/check`).then(r => r.data),
};

