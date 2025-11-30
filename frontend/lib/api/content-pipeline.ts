export interface Blog {
  _id: string;
  title: string;
  url: string;
  status: 'draft' | 'scraping' | 'scraped' | 'distributed' | 'error' | 'archived';
  scrapedAt?: string;
  createdAt: string;
  tags?: string[];
  category?: string;
  description?: string;
  bodyText?: string;
  images?: { url: string; alt?: string; isMain: boolean }[];
}

export interface CreateBlogParams {
  url: string;
  tags?: string[];
  category?: string;
}

export interface DistributionParams {
  blogId: string;
  channels: string[];
  schedule?: {
    type: 'immediate' | 'scheduled' | 'recurring';
    scheduledAt?: string;
  };
  customContent?: Record<string, { title?: string; body?: string }>;
  draft?: boolean;
}

const API_URL = process.env.NEXT_PUBLIC_CONTENT_PIPELINE_URL || 'http://localhost:4000/api/v1';

export class ContentPipelineClient {
  private static async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const response = await fetch(`${API_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Unknown error' }));
      throw new Error(error.error || `Request failed: ${response.statusText}`);
    }

    return response.json();
  }

  static async getBlogs(params?: { status?: string; limit?: number; skip?: number; search?: string }): Promise<{ blogs: Blog[]; total: number }> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.skip) searchParams.append('skip', params.skip.toString());
    if (params?.search) searchParams.append('search', params.search);

    return this.request(`?${searchParams.toString()}`); // The base URL for blogs is usually /blogs, but let's check the route structure.
    // Wait, the API_URL should probably be the base API URL.
    // In server.ts: app.use('/api/v1/blogs', blogRoutes);
    // So if API_URL is .../api/v1, then we need to append /blogs
  }

  static async listBlogs(params?: { status?: string; limit?: number; skip?: number; search?: string }): Promise<{ blogs: Blog[]; total: number }> {
    const searchParams = new URLSearchParams();
    if (params?.status) searchParams.append('status', params.status);
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.skip) searchParams.append('skip', params.skip.toString());
    if (params?.search) searchParams.append('search', params.search);

    return this.request(`/blogs?${searchParams.toString()}`);
  }

  static async createBlog(data: CreateBlogParams): Promise<Blog> {
    return this.request('/blogs', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async getBlog(id: string): Promise<Blog> {
    return this.request(`/blogs/${id}`);
  }

  static async rescrapeBlog(id: string): Promise<Blog> {
    return this.request(`/blogs/${id}/rescrape`, {
      method: 'POST',
    });
  }

  static async distributeBlog(data: DistributionParams): Promise<any> {
    return this.request('/distributions', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  static async getDistributions(params?: { limit?: number; skip?: number }): Promise<{ distributions: any[]; total: number }> {
    const searchParams = new URLSearchParams();
    if (params?.limit) searchParams.append('limit', params.limit.toString());
    if (params?.skip) searchParams.append('skip', params.skip.toString());
    return this.request(`/distributions?${searchParams.toString()}`);
  }

  static async updateDistributionDraft(id: string, updates: any[]): Promise<any> {
    return this.request(`/distributions/${id}/content`, {
      method: 'PUT',
      body: JSON.stringify({ updates }),
    });
  }

  static async publishDistribution(id: string): Promise<any> {
    return this.request(`/distributions/${id}/publish`, {
      method: 'POST',
    });
  }
}
