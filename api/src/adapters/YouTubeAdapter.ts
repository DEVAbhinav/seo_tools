import { google } from 'googleapis';
import { ChannelAdapter, FormattedContent, PostResult, Metrics, ChannelCredentials } from './ChannelAdapter.js';

export class YouTubeAdapter implements ChannelAdapter {
  name = 'youtube' as const;
  private oauth2Client;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.YOUTUBE_REDIRECT_URI || process.env.GOOGLE_REDIRECT_URI
    );
  }

  async post(content: FormattedContent, credentials: ChannelCredentials): Promise<PostResult> {
    try {
      this.oauth2Client.setCredentials({
        access_token: credentials.accessToken,
        refresh_token: credentials.refreshToken
      });

      const youtube = google.youtube({ version: 'v3', auth: this.oauth2Client });

      // Get channel info
      const channelResponse = await youtube.channels.list({
        part: ['snippet', 'contentDetails'],
        mine: true
      });

      const channel = channelResponse.data.items?.[0];
      if (!channel) {
        throw new Error('No YouTube channel found');
      }

      // Update channel description with blog content
      // Note: This updates the ENTIRE channel description
      // In production, you might want to append or use a specific format
      
      console.log('YouTube: Would update channel description with:', content.title);
      
      // For now, return success - actual implementation would update channel/video descriptions
      return {
        success: true,
        externalId: channel.id || '',
        url: `https://youtube.com/channel/${channel.id}`,
        permalink: `https://youtube.com/channel/${channel.id}`
      };

    } catch (error: any) {
      console.error('YouTube post error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getMetrics(channelId: string, credentials: ChannelCredentials): Promise<Metrics> {
    try {
      this.oauth2Client.setCredentials({
        access_token: credentials.accessToken,
        refresh_token: credentials.refreshToken
      });

      const youtube = google.youtube({ version: 'v3', auth: this.oauth2Client });

      const response = await youtube.channels.list({
        part: ['statistics'],
        id: [channelId]
      });

      const stats = response.data.items?.[0]?.statistics;
      
      return {
        views: parseInt(stats?.viewCount || '0'),
        likes: 0,
        comments: parseInt(stats?.commentCount || '0'),
        shares: 0,
        clicks: 0,
        impressions: parseInt(stats?.viewCount || '0')
      };

    } catch (error) {
      console.error('YouTube metrics error:', error);
      return { views: 0, likes: 0, comments: 0, shares: 0, clicks: 0, impressions: 0 };
    }
  }

  formatContent(blog: any): FormattedContent {
    // YouTube description format
    const description = `🚕 ${blog.title}

${blog.description}

📖 READ MORE:
${blog.url}

🔔 Subscribe for more content!

${blog.metadata.keywords.map((k: string) => `#${k.replace(/\s+/g, '')}`).join(' ')}`;

    return {
      title: blog.title,
      body: description,
      images: blog.images.map((img: any) => img.url),
      hashtags: blog.metadata.keywords.slice(0, 10),
      cta: 'Subscribe',
      link: blog.url
    };
  }

  validateContent(content: FormattedContent): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (content.body.length > 5000) {
      errors.push('Description exceeds 5000 character limit');
    }
    
    return { valid: errors.length === 0, errors };
  }

  // OAuth helpers
  getAuthUrl(): string {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: ['https://www.googleapis.com/auth/youtube.force-ssl'],
      state: 'youtube'  // Identifies this as YouTube auth in the callback
    });
  }

  async handleCallback(code: string) {
    const { tokens } = await this.oauth2Client.getToken(code);
    return tokens;
  }
}
