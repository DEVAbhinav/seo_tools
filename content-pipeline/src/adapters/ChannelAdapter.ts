import { ChannelName } from '../db/models.js';

// Types for adapters
export interface FormattedContent {
  title: string;
  body: string;
  images: string[];
  hashtags: string[];
  cta?: string;
  link?: string;
}

export interface PostResult {
  success: boolean;
  externalId?: string;
  url?: string;
  permalink?: string;
  error?: string;
}

export interface Metrics {
  views: number;
  likes: number;
  comments: number;
  shares: number;
  clicks: number;
  impressions: number;
}

export interface ChannelCredentials {
  accessToken?: string;
  refreshToken?: string;
  tokenExpiry?: Date;
  integrationToken?: string;
}

export interface ChannelAdapter {
  name: ChannelName;
  
  // Post content to channel (optional selectedId for multi-location channels like GMB)
  post(content: FormattedContent, credentials: ChannelCredentials, selectedId?: string): Promise<PostResult>;
  
  // Edit an existing post
  edit?(postId: string, content: FormattedContent, credentials: ChannelCredentials): Promise<PostResult>;
  
  // Delete a post
  delete?(postId: string, credentials: ChannelCredentials): Promise<boolean>;
  
  // Fetch metrics for a post
  getMetrics(postId: string, credentials: ChannelCredentials): Promise<Metrics>;
  
  // Format blog content for this channel
  formatContent(blog: {
    title: string;
    description: string;
    bodyText: string;
    images: { url: string; isMain: boolean }[];
    metadata: { keywords: string[] };
    url: string;
  }): FormattedContent;
  
  // Validate content before posting
  validateContent(content: FormattedContent): { valid: boolean; errors: string[] };
}
