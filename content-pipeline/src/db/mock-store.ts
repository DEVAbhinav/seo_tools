// In-memory store for testing without MongoDB

export interface MockBlog {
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
  status: 'draft' | 'ready' | 'distributed' | 'archived';
  scrapedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MockChannel {
  _id: string;
  name: 'gmb' | 'facebook' | 'medium' | 'youtube';
  displayName: string;
  status: 'connected' | 'disconnected' | 'error';
  config: Record<string, any>;
  stats: {
    totalPosts: number;
    lastPostAt?: Date;
    successRate: number;
  };
}

export interface MockDistribution {
  _id: string;
  blog: string;
  channels: string[];
  status: 'pending' | 'processing' | 'completed' | 'partial' | 'failed';
  schedule: {
    type: 'immediate' | 'scheduled';
    scheduledFor?: Date;
  };
  jobs: MockDistributionJob[];
  createdAt: Date;
  updatedAt: Date;
}

export interface MockDistributionJob {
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

// Generate simple IDs
let idCounter = 1;
export function generateId(): string {
  return `mock_${Date.now()}_${idCounter++}`;
}

// In-memory stores
class MockStore {
  blogs: Map<string, MockBlog> = new Map();
  channels: Map<string, MockChannel> = new Map();
  distributions: Map<string, MockDistribution> = new Map();
  jobs: Map<string, MockDistributionJob> = new Map();

  constructor() {
    // Initialize with default channels (disconnected)
    this.initializeChannels();
  }

  private initializeChannels() {
    const defaultChannels: Omit<MockChannel, '_id'>[] = [
      {
        name: 'gmb',
        displayName: 'Google My Business',
        status: 'disconnected',
        config: {},
        stats: { totalPosts: 0, successRate: 100 },
      },
      {
        name: 'facebook',
        displayName: 'Facebook',
        status: 'disconnected',
        config: {},
        stats: { totalPosts: 0, successRate: 100 },
      },
      {
        name: 'medium',
        displayName: 'Medium',
        status: 'disconnected',
        config: {},
        stats: { totalPosts: 0, successRate: 100 },
      },
      {
        name: 'youtube',
        displayName: 'YouTube',
        status: 'disconnected',
        config: {},
        stats: { totalPosts: 0, successRate: 100 },
      },
    ];

    for (const channel of defaultChannels) {
      const id = generateId();
      this.channels.set(channel.name, { _id: id, ...channel });
    }
  }

  // Blog operations
  createBlog(url: string): MockBlog {
    const id = generateId();
    const blog: MockBlog = {
      _id: id,
      url,
      title: '',
      status: 'draft',
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.blogs.set(id, blog);
    return blog;
  }

  getBlog(id: string): MockBlog | undefined {
    return this.blogs.get(id);
  }

  getAllBlogs(): MockBlog[] {
    return Array.from(this.blogs.values());
  }

  updateBlog(id: string, updates: Partial<MockBlog>): MockBlog | undefined {
    const blog = this.blogs.get(id);
    if (blog) {
      Object.assign(blog, updates, { updatedAt: new Date() });
      return blog;
    }
    return undefined;
  }

  deleteBlog(id: string): boolean {
    return this.blogs.delete(id);
  }

  // Channel operations
  getChannel(name: string): MockChannel | undefined {
    return this.channels.get(name);
  }

  getAllChannels(): MockChannel[] {
    return Array.from(this.channels.values());
  }

  updateChannel(name: string, updates: Partial<MockChannel>): MockChannel | undefined {
    const channel = this.channels.get(name);
    if (channel) {
      Object.assign(channel, updates);
      return channel;
    }
    return undefined;
  }

  // Distribution operations
  createDistribution(blogId: string, channels: string[], schedule: any): MockDistribution {
    const id = generateId();
    const distribution: MockDistribution = {
      _id: id,
      blog: blogId,
      channels,
      status: 'pending',
      schedule: schedule || { type: 'immediate' },
      jobs: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.distributions.set(id, distribution);
    return distribution;
  }

  getDistribution(id: string): MockDistribution | undefined {
    return this.distributions.get(id);
  }

  getAllDistributions(): MockDistribution[] {
    return Array.from(this.distributions.values()).sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
    );
  }

  updateDistribution(id: string, updates: Partial<MockDistribution>): MockDistribution | undefined {
    const dist = this.distributions.get(id);
    if (dist) {
      Object.assign(dist, updates, { updatedAt: new Date() });
      return dist;
    }
    return undefined;
  }

  // Job operations
  createJob(distId: string, blogId: string, channel: string): MockDistributionJob {
    const id = generateId();
    const job: MockDistributionJob = {
      _id: id,
      distribution: distId,
      blog: blogId,
      channel,
      status: 'pending',
      attempts: 0,
    };
    this.jobs.set(id, job);
    
    // Add to distribution's jobs array
    const dist = this.distributions.get(distId);
    if (dist) {
      dist.jobs.push(job);
    }
    
    return job;
  }

  updateJob(id: string, updates: Partial<MockDistributionJob>): MockDistributionJob | undefined {
    const job = this.jobs.get(id);
    if (job) {
      Object.assign(job, updates);
      
      // Update the job in the distribution's jobs array too
      const dist = this.distributions.get(job.distribution);
      if (dist) {
        const jobIndex = dist.jobs.findIndex(j => j._id === id);
        if (jobIndex >= 0) {
          dist.jobs[jobIndex] = job;
        }
      }
      
      return job;
    }
    return undefined;
  }

  getJobsByDistribution(distId: string): MockDistributionJob[] {
    return Array.from(this.jobs.values()).filter(j => j.distribution === distId);
  }
}

// Singleton instance
export const mockStore = new MockStore();
