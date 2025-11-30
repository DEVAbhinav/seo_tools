import axios from 'axios';
import { ChannelAdapter, FormattedContent, PostResult, Metrics, ChannelCredentials } from './ChannelAdapter.js';

export class MediumAdapter implements ChannelAdapter {
  name = 'medium' as const;
  private baseUrl = 'https://api.medium.com/v1';

  async post(content: FormattedContent, credentials: ChannelCredentials): Promise<PostResult> {
    try {
      if (!credentials.integrationToken) {
        throw new Error('Medium integration token not configured');
      }

      // First get user ID
      const userResponse = await axios.get(`${this.baseUrl}/me`, {
        headers: {
          'Authorization': `Bearer ${credentials.integrationToken}`,
          'Content-Type': 'application/json'
        }
      });

      const userId = userResponse.data.data.id;

      // Create post
      const response = await axios.post(
        `${this.baseUrl}/users/${userId}/posts`,
        {
          title: content.title,
          contentFormat: 'html',
          content: this.buildHtmlContent(content),
          tags: content.hashtags.slice(0, 5),
          publishStatus: 'public',
          canonicalUrl: content.link
        },
        {
          headers: {
            'Authorization': `Bearer ${credentials.integrationToken}`,
            'Content-Type': 'application/json'
          }
        }
      );

      return {
        success: true,
        externalId: response.data.data.id,
        url: response.data.data.url,
        permalink: response.data.data.url
      };

    } catch (error: any) {
      console.error('Medium post error:', error.response?.data || error.message);
      return {
        success: false,
        error: error.response?.data?.errors?.[0]?.message || error.message
      };
    }
  }

  private buildHtmlContent(content: FormattedContent): string {
    let html = `<h1>${content.title}</h1>`;
    
    if (content.images.length > 0) {
      html += `<figure><img src="${content.images[0]}" alt="${content.title}"></figure>`;
    }
    
    html += `<p>${content.body}</p>`;
    
    if (content.link) {
      html += `<hr><p><em>Originally published at <a href="${content.link}">${content.link}</a></em></p>`;
    }
    
    return html;
  }

  async getMetrics(postId: string, credentials: ChannelCredentials): Promise<Metrics> {
    // Medium API doesn't provide post metrics
    // Would need to use partner program stats or scraping
    return {
      views: 0,
      likes: 0,
      comments: 0,
      shares: 0,
      clicks: 0,
      impressions: 0
    };
  }

  formatContent(blog: any): FormattedContent {
    // Medium: full article with canonical URL
    return {
      title: blog.title,
      body: blog.bodyText || blog.description,
      images: blog.images.map((img: any) => img.url),
      hashtags: blog.metadata.keywords.slice(0, 5),
      cta: 'Read the original article',
      link: blog.url
    };
  }

  validateContent(content: FormattedContent): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (!content.title || content.title.length < 5) {
      errors.push('Title must be at least 5 characters');
    }
    
    if (content.hashtags.length > 5) {
      errors.push('Maximum 5 tags allowed on Medium');
    }
    
    return { valid: errors.length === 0, errors };
  }

  // No OAuth - user provides integration token manually
  async verifyToken(token: string) {
    const response = await axios.get(`${this.baseUrl}/me`, {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      }
    });
    return response.data.data;
  }
}
