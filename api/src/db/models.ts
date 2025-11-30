import { Schema, model, Document } from 'mongoose';

// ============ SYSTEM CONFIG ============
export interface ISystemConfig extends Document {
  timezone: string;
  rateLimit: {
    gmb: number;
    facebook: number;
    medium: number;
    youtube: number;
  };
  features: {
    schedulingEnabled: boolean;
    analyticsEnabled: boolean;
  };
  createdAt: Date;
  updatedAt: Date;
}

const systemConfigSchema = new Schema<ISystemConfig>({
  timezone: { type: String, default: 'Asia/Kolkata' },
  rateLimit: {
    gmb: { type: Number, default: 1 },
    facebook: { type: Number, default: 5 },
    medium: { type: Number, default: 1 },
    youtube: { type: Number, default: 2 }
  },
  features: {
    schedulingEnabled: { type: Boolean, default: true },
    analyticsEnabled: { type: Boolean, default: true }
  }
}, { timestamps: true });

export const SystemConfig = model<ISystemConfig>('SystemConfig', systemConfigSchema);

// ============ CHANNEL ============
export type ChannelName = 'gmb' | 'facebook' | 'medium' | 'youtube';
export type ChannelStatus = 'connected' | 'disconnected' | 'error';

export interface IChannel extends Document {
  name: ChannelName;
  status: ChannelStatus;
  accountInfo: {
    id?: string;
    name?: string;
    email?: string;
  };
  // GMB-specific: selected business location
  settings?: {
    selectedLocationId?: string;
    selectedLocationName?: string;
  };
  credentials: {
    accessToken?: string;
    refreshToken?: string;
    tokenExpiry?: Date;
    integrationToken?: string; // For Medium
  };
  stats: {
    totalPosts: number;
    successRate: number;
    lastPostAt?: Date;
  };
  error?: {
    message: string;
    count: number;
    lastOccurred: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const channelSchema = new Schema<IChannel>({
  name: {
    type: String,
    enum: ['gmb', 'facebook', 'medium', 'youtube'],
    required: true,
    unique: true
  },
  status: {
    type: String,
    enum: ['connected', 'disconnected', 'error'],
    default: 'disconnected'
  },
  accountInfo: {
    id: String,
    name: String,
    email: String
  },
  settings: {
    selectedLocationId: String,
    selectedLocationName: String
  },
  credentials: {
    accessToken: String,
    refreshToken: String,
    tokenExpiry: Date,
    integrationToken: String
  },
  stats: {
    totalPosts: { type: Number, default: 0 },
    successRate: { type: Number, default: 100 },
    lastPostAt: Date
  },
  error: {
    message: String,
    count: Number,
    lastOccurred: Date
  }
}, { timestamps: true });

export const Channel = model<IChannel>('Channel', channelSchema);

// ============ BLOG ============
export type BlogStatus = 'draft' | 'scraping' | 'scraped' | 'formatted' | 'distributed' | 'error';

export interface IBlog extends Document {
  url: string;
  title: string;
  description: string;
  bodyText: string;
  bodyHtml: string;
  images: {
    url: string;
    alt?: string;
    isMain: boolean;
  }[];
  metadata: {
    keywords: string[];
    author?: string;
    publishedDate?: Date;
    canonicalUrl?: string;
  };
  status: BlogStatus;
  tags: string[];
  category?: string;
  scrapedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const blogSchema = new Schema<IBlog>({
  url: { type: String, required: true, unique: true },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  bodyText: { type: String, default: '' },
  bodyHtml: { type: String, default: '' },
  images: [{
    url: String,
    alt: String,
    isMain: { type: Boolean, default: false }
  }],
  metadata: {
    keywords: [String],
    author: String,
    publishedDate: Date,
    canonicalUrl: String
  },
  status: {
    type: String,
    enum: ['draft', 'scraping', 'scraped', 'formatted', 'distributed', 'error'],
    default: 'draft'
  },
  tags: [String],
  category: String,
  scrapedAt: Date
}, { timestamps: true });

export const Blog = model<IBlog>('Blog', blogSchema);

// ============ DISTRIBUTION ============
export type DistributionStatus = 'draft' | 'pending' | 'in_progress' | 'completed' | 'partial' | 'failed' | 'cancelled';
export type ScheduleType = 'immediate' | 'scheduled' | 'recurring';

export interface IDistribution extends Document {
  blog: Schema.Types.ObjectId;
  status: DistributionStatus;
  channels: {
    name: ChannelName;
    enabled: boolean;
    customContent?: {
      title?: string;
      body?: string;
    };
  }[];
  schedule: {
    type: ScheduleType;
    scheduledAt?: Date;
    timezone: string;
    recurring?: {
      frequency: 'weekly' | 'biweekly' | 'monthly';
      nextRun?: Date;
    };
  };
  metrics: {
    totalReach: number;
    totalEngagement: number;
  };
  startedAt?: Date;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const distributionSchema = new Schema<IDistribution>({
  blog: { type: Schema.Types.ObjectId, ref: 'Blog', required: true },
  status: {
    type: String,
    enum: ['draft', 'pending', 'in_progress', 'completed', 'partial', 'failed', 'cancelled'],
    default: 'draft'
  },
  channels: [{
    name: { type: String, enum: ['gmb', 'facebook', 'medium', 'youtube'] },
    enabled: { type: Boolean, default: true },
    customContent: {
      title: String,
      body: String
    }
  }],
  schedule: {
    type: { type: String, enum: ['immediate', 'scheduled', 'recurring'], default: 'immediate' },
    scheduledAt: Date,
    timezone: { type: String, default: 'Asia/Kolkata' },
    recurring: {
      frequency: { type: String, enum: ['weekly', 'biweekly', 'monthly'] },
      nextRun: Date
    }
  },
  metrics: {
    totalReach: { type: Number, default: 0 },
    totalEngagement: { type: Number, default: 0 }
  },
  startedAt: Date,
  completedAt: Date
}, { timestamps: true });

export const Distribution = model<IDistribution>('Distribution', distributionSchema);

// ============ DISTRIBUTION JOB ============
export type JobStatus = 'queued' | 'processing' | 'success' | 'failed' | 'cancelled';

export interface IDistributionJob extends Document {
  distribution: Schema.Types.ObjectId;
  blog: Schema.Types.ObjectId;
  channel: ChannelName;
  status: JobStatus;
  formattedContent: {
    title: string;
    body: string;
    images: string[];
    hashtags: string[];
    cta?: string;
    link?: string;
  };
  scheduledAt?: Date;
  postedAt?: Date;
  result?: {
    externalId?: string;
    url?: string;
    permalink?: string;
  };
  retry: {
    attempts: number;
    maxAttempts: number;
    lastError?: string;
    nextRetryAt?: Date;
  };
  createdAt: Date;
  updatedAt: Date;
}

const distributionJobSchema = new Schema<IDistributionJob>({
  distribution: { type: Schema.Types.ObjectId, ref: 'Distribution', required: true },
  blog: { type: Schema.Types.ObjectId, ref: 'Blog', required: true },
  channel: { type: String, enum: ['gmb', 'facebook', 'medium', 'youtube'], required: true },
  status: {
    type: String,
    enum: ['queued', 'processing', 'success', 'failed', 'cancelled'],
    default: 'queued'
  },
  formattedContent: {
    title: String,
    body: String,
    images: [String],
    hashtags: [String],
    cta: String,
    link: String
  },
  scheduledAt: Date,
  postedAt: Date,
  result: {
    externalId: String,
    url: String,
    permalink: String
  },
  retry: {
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, default: 3 },
    lastError: String,
    nextRetryAt: Date
  }
}, { timestamps: true });

export const DistributionJob = model<IDistributionJob>('DistributionJob', distributionJobSchema);

// ============ ANALYTICS SNAPSHOT ============
export interface IAnalyticsSnapshot extends Document {
  blog: Schema.Types.ObjectId;
  job: Schema.Types.ObjectId;
  channel: ChannelName;
  metrics: {
    views: number;
    likes: number;
    comments: number;
    shares: number;
    clicks: number;
    impressions: number;
  };
  calculated: {
    ctr: number;
    engagementRate: number;
  };
  snapshotAt: Date;
  createdAt: Date;
}

const analyticsSnapshotSchema = new Schema<IAnalyticsSnapshot>({
  blog: { type: Schema.Types.ObjectId, ref: 'Blog', required: true },
  job: { type: Schema.Types.ObjectId, ref: 'DistributionJob', required: true },
  channel: { type: String, enum: ['gmb', 'facebook', 'medium', 'youtube'], required: true },
  metrics: {
    views: { type: Number, default: 0 },
    likes: { type: Number, default: 0 },
    comments: { type: Number, default: 0 },
    shares: { type: Number, default: 0 },
    clicks: { type: Number, default: 0 },
    impressions: { type: Number, default: 0 }
  },
  calculated: {
    ctr: { type: Number, default: 0 },
    engagementRate: { type: Number, default: 0 }
  },
  snapshotAt: { type: Date, default: Date.now }
}, { timestamps: true });

export const AnalyticsSnapshot = model<IAnalyticsSnapshot>('AnalyticsSnapshot', analyticsSnapshotSchema);
