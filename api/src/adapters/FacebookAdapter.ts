import axios from 'axios';
import { ChannelAdapter, FormattedContent, PostResult, Metrics, ChannelCredentials } from './ChannelAdapter.js';

export class FacebookAdapter implements ChannelAdapter {
  name = 'facebook' as const;
  private baseUrl = 'https://graph.facebook.com/v18.0';

  async post(content: FormattedContent, credentials: ChannelCredentials): Promise<PostResult> {
    try {
      // In production, you'd need the page ID stored with credentials
      const pageId = 'me'; // Placeholder - should come from credentials
      
      const response = await axios.post(
        `${this.baseUrl}/${pageId}/feed`,
        {
          message: content.body,
          link: content.link
        },
        {
          params: { access_token: credentials.accessToken }
        }
      );

      return {
        success: true,
        externalId: response.data.id,
        url: `https://facebook.com/${response.data.id}`,
        permalink: `https://facebook.com/${response.data.id}`
      };

    } catch (error: any) {
      console.error('Facebook post error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.error?.message || error.message
      };
    }
  }

  async getMetrics(postId: string, credentials: ChannelCredentials): Promise<Metrics> {
    try {
      const response = await axios.get(`${this.baseUrl}/${postId}/insights`, {
        params: {
          access_token: credentials.accessToken,
          metric: 'post_impressions,post_engagements,post_clicks'
        }
      });

      const data = response.data.data || [];
      const getMetric = (name: string) => 
        data.find((m: any) => m.name === name)?.values?.[0]?.value || 0;

      return {
        views: getMetric('post_impressions'),
        likes: 0, // Would need separate call
        comments: 0,
        shares: 0,
        clicks: getMetric('post_clicks'),
        impressions: getMetric('post_impressions')
      };

    } catch (error) {
      console.error('Facebook metrics error:', error);
      return { views: 0, likes: 0, comments: 0, shares: 0, clicks: 0, impressions: 0 };
    }
  }

  formatContent(blog: any): FormattedContent {
    // Facebook: engaging hook, max 500 chars recommended
    const hook = blog.title;
    const description = blog.description.substring(0, 300);
    const hashtags = blog.metadata.keywords.slice(0, 5).map((k: string) => `#${k.replace(/\s+/g, '')}`);
    
    const mainImage = blog.images.find((img: any) => img.isMain)?.url || blog.images[0]?.url;

    return {
      title: blog.title,
      body: `${hook}\n\n${description}\n\n👉 Read more: ${blog.url}\n\n${hashtags.join(' ')}`,
      images: mainImage ? [mainImage] : [],
      hashtags: blog.metadata.keywords.slice(0, 5),
      cta: 'Read More',
      link: blog.url
    };
  }

  validateContent(content: FormattedContent): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (content.body.length > 63206) {
      errors.push('Body exceeds Facebook character limit');
    }
    
    return { valid: errors.length === 0, errors };
  }

  // OAuth helpers
  getAuthUrl(): string {
    const params = new URLSearchParams({
      client_id: process.env.FACEBOOK_APP_ID || '',
      redirect_uri: process.env.FACEBOOK_REDIRECT_URI || '',
      scope: 'pages_manage_posts,pages_read_engagement,pages_show_list',
      response_type: 'code',
      state: 'facebook_auth'
    });
    return `https://www.facebook.com/v18.0/dialog/oauth?${params}`;
  }

  async handleCallback(code: string) {
    // Exchange code for access token
    const response = await axios.get(`${this.baseUrl}/oauth/access_token`, {
      params: {
        client_id: process.env.FACEBOOK_APP_ID,
        client_secret: process.env.FACEBOOK_APP_SECRET,
        redirect_uri: process.env.FACEBOOK_REDIRECT_URI,
        code
      }
    });

    const userToken = response.data.access_token;

    // Get page access token (doesn't expire)
    const pagesResponse = await axios.get(`${this.baseUrl}/me/accounts`, {
      params: { access_token: userToken }
    });

    const page = pagesResponse.data.data[0];
    return {
      access_token: page.access_token,
      page_id: page.id,
      page_name: page.name
    };
  }
}
