import { google } from 'googleapis';
import { ChannelAdapter, FormattedContent, PostResult, Metrics, ChannelCredentials } from './ChannelAdapter.js';

export interface GMBLocation {
  id: string;           // e.g., "locations/123456789"
  name: string;         // Business name
  address?: string;     // Formatted address
  accountId: string;    // Parent account ID
}

// Cache locations to avoid hitting rate limits
const locationCache: { locations: GMBLocation[]; timestamp: number } = {
  locations: [],
  timestamp: 0
};
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

export class GMBAdapter implements ChannelAdapter {
  name = 'gmb' as const;
  private oauth2Client;

  constructor() {
    this.oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
      process.env.GOOGLE_REDIRECT_URI
    );
  }

  // List all business locations the user has access to (with caching)
  async listLocations(credentials: ChannelCredentials, forceRefresh = false): Promise<GMBLocation[]> {
    // Return cached if still valid
    if (!forceRefresh && locationCache.locations.length > 0 && Date.now() - locationCache.timestamp < CACHE_TTL) {
      console.log('GMB: Using cached locations (' + locationCache.locations.length + ' locations)');
      return locationCache.locations;
    }

    const locations: GMBLocation[] = [];
    
    try {
      this.oauth2Client.setCredentials({
        access_token: credentials.accessToken,
        refresh_token: credentials.refreshToken
      });

      // Get all accounts
      const accountManagement = google.mybusinessaccountmanagement({
        version: 'v1',
        auth: this.oauth2Client
      });

      const accountsResponse = await accountManagement.accounts.list();
      const accounts = accountsResponse.data.accounts || [];

      // Get locations for each account
      const businessInfo = google.mybusinessbusinessinformation({
        version: 'v1',
        auth: this.oauth2Client
      });

      for (const account of accounts) {
        if (!account.name) continue;
        
        try {
          const locationsResponse = await businessInfo.accounts.locations.list({
            parent: account.name,
            readMask: 'name,title,storefrontAddress'
          });

          for (const loc of locationsResponse.data.locations || []) {
            const address = loc.storefrontAddress;
            const formattedAddress = address 
              ? [address.addressLines?.join(', '), address.locality, address.administrativeArea].filter(Boolean).join(', ')
              : undefined;

            locations.push({
              id: loc.name || '',
              name: loc.title || 'Unnamed Location',
              address: formattedAddress,
              accountId: account.name
            });
          }
        } catch (e) {
          console.error(`Failed to list locations for account ${account.name}:`, e);
        }
      }

      // Cache the results
      locationCache.locations = locations;
      locationCache.timestamp = Date.now();
      console.log('GMB: Cached', locations.length, 'locations');

      return locations;
    } catch (error: any) {
      console.error('Failed to list GMB locations:', error);
      throw new Error(`Failed to list locations: ${error.message}`);
    }
  }

  async post(content: FormattedContent, credentials: ChannelCredentials, selectedLocationId?: string): Promise<PostResult> {
    console.log('=== GMB POST START ===');
    console.log('GMB: Has accessToken:', !!credentials.accessToken, '- length:', credentials.accessToken?.length);
    console.log('GMB: Has refreshToken:', !!credentials.refreshToken, '- length:', credentials.refreshToken?.length);
    console.log('GMB: Selected location ID:', selectedLocationId || 'none (will use first)');
    
    try {
      this.oauth2Client.setCredentials({
        access_token: credentials.accessToken,
        refresh_token: credentials.refreshToken
      });

      let accountName: string | undefined;
      let locationName: string | undefined;
      let businessTitle: string | undefined;

      // If a specific location is selected, use it
      if (selectedLocationId) {
        // selectedLocationId format: "locations/123456789"
        // We need to find which account it belongs to
        console.log('GMB: Fetching locations to find selected one...');
        const allLocations = await this.listLocations(credentials);
        console.log('GMB: Found', allLocations.length, 'locations');
        const selectedLoc = allLocations.find(l => l.id === selectedLocationId);
        
        if (!selectedLoc) {
          console.log('GMB: Selected location not found in list');
          return {
            success: false,
            error: 'Selected location not found. Please reconnect or select a different location.'
          };
        }

        accountName = selectedLoc.accountId;
        locationName = selectedLoc.id;
        businessTitle = selectedLoc.name;
        console.log('GMB: Using selected location:', locationName, '-', businessTitle);
      } else {
        // Fallback to first available location
        console.log('GMB: No location selected, fetching accounts...');
        const accountManagement = google.mybusinessaccountmanagement({
          version: 'v1',
          auth: this.oauth2Client
        });

        const accountsResponse = await accountManagement.accounts.list();
        console.log('GMB: Accounts API response status:', accountsResponse.status);
        const accounts = accountsResponse.data.accounts;
        console.log('GMB: Found', accounts?.length || 0, 'accounts');
        
        if (!accounts || accounts.length === 0) {
          return {
            success: false,
            error: 'No Google Business Profile accounts found. Please set up your business on Google.'
          };
        }

        accountName = accounts[0].name || undefined;
        console.log('GMB: Found account:', accountName);

        const businessInfo = google.mybusinessbusinessinformation({
          version: 'v1',
          auth: this.oauth2Client
        });

        const locationsResponse = await businessInfo.accounts.locations.list({
          parent: accountName!,
          readMask: 'name,title,storefrontAddress'
        });

        const locationsData = locationsResponse.data.locations;
        
        if (!locationsData || locationsData.length === 0) {
          return {
            success: false,
            error: 'No business locations found. Please add a location to your Google Business Profile.'
          };
        }

        locationName = locationsData[0].name || undefined;
        businessTitle = locationsData[0].title || undefined;
        console.log('GMB: Using first location:', locationName, '-', businessTitle);
      }

      // Step 3: Create a local post
      const postUrl = `https://mybusiness.googleapis.com/v4/${accountName}/${locationName}/localPosts`;
      console.log('GMB: Posting to URL:', postUrl);
      
      const postBody = {
        languageCode: 'en',
        summary: content.body.substring(0, 1500), // GMB limit
        callToAction: content.link ? {
          actionType: 'LEARN_MORE',
          url: content.link
        } : undefined,
        media: content.images && content.images.length > 0 ? [{
          mediaFormat: 'PHOTO',
          sourceUrl: content.images[0]
        }] : undefined,
        topicType: 'STANDARD'
      };
      console.log('GMB: Post body (summary length):', postBody.summary.length, 'chars');

      const response = await fetch(postUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${credentials.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(postBody)
      });

      console.log('GMB: API Response status:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('GMB API Error Response:', errorText);
        
        // Fallback: Try the v1 API if v4 fails
        console.log('GMB: Trying v1 API fallback...');
        return await this.postViaV1Api(content, credentials, accountName!, locationName!);
      }

      const postData = await response.json() as { name?: string };
      console.log('GMB: Post created successfully! Response:', JSON.stringify(postData));
      const postId = postData.name; // e.g., "accounts/123/locations/456/localPosts/789"
      
      // Construct the public URL using locationName
      const locationId = locationName?.split('/').pop();
      const publicUrl = `https://www.google.com/maps/place/?q=place_id:${locationId}`;
      
      console.log('GMB: Post ID:', postId);
      console.log('=== GMB POST SUCCESS ===');

      return {
        success: true,
        externalId: postId,
        url: publicUrl,
        permalink: `https://business.google.com/posts/l/${locationId}`
      };

    } catch (error: any) {
      console.error('GMB post error:', error);
      
      // Check for specific error types
      if (error.code === 401 || error.message?.includes('invalid_grant')) {
        return {
          success: false,
          error: 'Authentication expired. Please reconnect your Google account.'
        };
      }
      
      if (error.code === 403) {
        console.log('=== GMB POST FAILED (403) ===');
        return {
          success: false,
          error: 'Permission denied. Make sure you have access to manage this business.'
        };
      }

      console.log('=== GMB POST FAILED ===');
      return {
        success: false,
        error: error.message || 'Failed to post to Google Business Profile'
      };
    }
  }

  // Fallback method using different API approach
  private async postViaV1Api(
    content: FormattedContent, 
    credentials: ChannelCredentials,
    accountName: string,
    locationName: string
  ): Promise<PostResult> {
    console.log('GMB v1 Fallback: Starting...');
    try {
      // Try using the Business Profile API v1 for posts
      const v1Url = `https://mybusinessbusinessinformation.googleapis.com/v1/${locationName}:updateLocalPost`;
      console.log('GMB v1: Posting to URL:', v1Url);
      
      const response = await fetch(v1Url, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${credentials.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          summary: content.body.substring(0, 1500),
          callToAction: content.link ? {
            actionType: 'LEARN_MORE',
            url: content.link
          } : undefined
        })
      });

      console.log('GMB v1: Response status:', response.status, response.statusText);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('GMB v1 API Error:', errorText);
        console.log('=== GMB POST FAILED (v1 fallback) ===');
        return {
          success: false,
          error: `Google Business API error: ${response.status} - ${errorText}`
        };
      }

      const postData = await response.json() as { name?: string };
      console.log('GMB v1: Post created! Response:', JSON.stringify(postData));
      console.log('=== GMB POST SUCCESS (v1) ===');
      
      return {
        success: true,
        externalId: postData.name || `gmb_${Date.now()}`,
        url: `https://business.google.com/dashboard/l/${locationName.split('/').pop()}`,
        permalink: `https://business.google.com`
      };

    } catch (error: any) {
      console.error('GMB v1 fallback error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  async getMetrics(postId: string, credentials: ChannelCredentials): Promise<Metrics> {
    // GMB metrics require Business Profile Performance API
    // Returning placeholder metrics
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
    // GMB posts: max 1500 chars, focus on CTA
    const bodyText = blog.bodyText || blog.description;
    const truncatedBody = bodyText.substring(0, 1200);
    
    const mainImage = blog.images.find((img: any) => img.isMain)?.url || blog.images[0]?.url;

    return {
      title: blog.title,
      body: `${truncatedBody}\n\n📍 Learn more: ${blog.url}`,
      images: mainImage ? [mainImage] : [],
      hashtags: blog.metadata.keywords.slice(0, 3),
      cta: 'Learn More',
      link: blog.url
    };
  }

  validateContent(content: FormattedContent): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    
    if (content.body.length > 1500) {
      errors.push('Body exceeds 1500 character limit for GMB');
    }
    
    return { valid: errors.length === 0, errors };
  }

  // OAuth helpers
  getAuthUrl(): string {
    return this.oauth2Client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: ['https://www.googleapis.com/auth/business.manage'],
      state: 'gmb'  // Identifies this as GMB auth in the callback
    });
  }

  async handleCallback(code: string) {
    const { tokens } = await this.oauth2Client.getToken(code);
    return tokens;
  }
}
