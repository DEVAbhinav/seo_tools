import { Router, Request, Response } from 'express';
import { Channel, ChannelName } from '../../db/models.js';
import { getAdapter, GMBAdapter, FacebookAdapter, MediumAdapter, YouTubeAdapter } from '../../adapters/AdapterFactory.js';
import CryptoJS from 'crypto-js';

export const channelRoutes = Router();

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-me';

// Encrypt sensitive data
function encrypt(text: string): string {
  return CryptoJS.AES.encrypt(text, ENCRYPTION_KEY).toString();
}

function decrypt(ciphertext: string): string {
  const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
  return bytes.toString(CryptoJS.enc.Utf8);
}

// List all channels with status
channelRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const channels = await Channel.find().select('-credentials');
    
    // Ensure all channel types exist
    const channelNames: ChannelName[] = ['gmb', 'facebook', 'medium', 'youtube'];
    const existingNames = channels.map(c => c.name);
    
    for (const name of channelNames) {
      if (!existingNames.includes(name)) {
        channels.push(new Channel({ 
          name, 
          status: 'disconnected',
          stats: { totalPosts: 0, successRate: 100 }
        }));
      }
    }

    res.json(channels);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get OAuth URL for a channel (also aliased as /connect for frontend compatibility)
channelRoutes.get('/:channelName/auth-url', async (req: Request, res: Response) => {
  try {
    const { channelName } = req.params;
    let authUrl: string;

    switch (channelName) {
      case 'gmb':
        authUrl = new GMBAdapter().getAuthUrl();
        break;
      case 'facebook':
        authUrl = new FacebookAdapter().getAuthUrl();
        break;
      case 'youtube':
        authUrl = new YouTubeAdapter().getAuthUrl();
        break;
      case 'medium':
        return res.json({ 
          message: 'Medium uses integration tokens. No OAuth flow needed.',
          instructions: 'Get your token from medium.com/me/settings and POST to /channels/medium/connect'
        });
      default:
        return res.status(400).json({ error: 'Unknown channel' });
    }

    res.json({ authUrl, url: authUrl }); // Include both for compatibility
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Alias for frontend - /connect redirects to OAuth
channelRoutes.get('/:channelName/connect', async (req: Request, res: Response) => {
  try {
    const { channelName } = req.params;
    let authUrl: string;

    switch (channelName) {
      case 'gmb':
        authUrl = new GMBAdapter().getAuthUrl();
        break;
      case 'facebook':
        authUrl = new FacebookAdapter().getAuthUrl();
        break;
      case 'youtube':
        authUrl = new YouTubeAdapter().getAuthUrl();
        break;
      case 'medium':
        return res.json({ 
          message: 'Medium uses integration tokens. No OAuth flow needed.',
          instructions: 'Get your token from medium.com/me/settings and POST to /channels/medium/connect'
        });
      default:
        return res.status(400).json({ error: 'Unknown channel' });
    }

    res.json({ url: authUrl, authUrl });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// OAuth callback handler for Google (GMB/YouTube)
channelRoutes.get('/google/callback', async (req: Request, res: Response) => {
  try {
    const { code, state } = req.query;
    
    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    // Determine which channel (gmb or youtube) based on state or default to gmb
    const channelName = (state === 'youtube' ? 'youtube' : 'gmb') as ChannelName;
    
    const adapter = channelName === 'youtube' 
      ? new YouTubeAdapter() 
      : new GMBAdapter();
    
    const tokens = await adapter.handleCallback(code as string);

    // Save channel credentials
    await Channel.findOneAndUpdate(
      { name: channelName },
      {
        name: channelName,
        status: 'connected',
        credentials: {
          accessToken: encrypt(tokens.access_token || ''),
          refreshToken: encrypt(tokens.refresh_token || ''),
          tokenExpiry: tokens.expiry_date ? new Date(tokens.expiry_date) : undefined
        },
        stats: { totalPosts: 0, successRate: 100 }
      },
      { upsert: true, new: true }
    );

    // Redirect to frontend
    res.redirect(`${process.env.FRONTEND_URL}/channels?connected=${channelName}`);

  } catch (error: any) {
    console.error('Google OAuth error:', error);
    res.redirect(`${process.env.FRONTEND_URL}/channels?error=${encodeURIComponent(error.message)}`);
  }
});

// OAuth callback for Facebook
channelRoutes.get('/facebook/callback', async (req: Request, res: Response) => {
  try {
    const { code } = req.query;
    
    if (!code) {
      return res.status(400).json({ error: 'Authorization code required' });
    }

    const adapter = new FacebookAdapter();
    const result = await adapter.handleCallback(code as string);

    await Channel.findOneAndUpdate(
      { name: 'facebook' },
      {
        name: 'facebook',
        status: 'connected',
        accountInfo: {
          id: result.page_id,
          name: result.page_name
        },
        credentials: {
          accessToken: encrypt(result.access_token)
        },
        stats: { totalPosts: 0, successRate: 100 }
      },
      { upsert: true, new: true }
    );

    res.redirect(`${process.env.FRONTEND_URL}/channels?connected=facebook`);

  } catch (error: any) {
    console.error('Facebook OAuth error:', error);
    res.redirect(`${process.env.FRONTEND_URL}/channels?error=${encodeURIComponent(error.message)}`);
  }
});

// Connect Medium with integration token
channelRoutes.post('/medium/connect', async (req: Request, res: Response) => {
  try {
    const { integrationToken } = req.body;
    
    if (!integrationToken) {
      return res.status(400).json({ error: 'Integration token required' });
    }

    // Verify token
    const adapter = new MediumAdapter();
    const userInfo = await adapter.verifyToken(integrationToken);

    await Channel.findOneAndUpdate(
      { name: 'medium' },
      {
        name: 'medium',
        status: 'connected',
        accountInfo: {
          id: userInfo.id,
          name: userInfo.name
        },
        credentials: {
          integrationToken: encrypt(integrationToken)
        },
        stats: { totalPosts: 0, successRate: 100 }
      },
      { upsert: true, new: true }
    );

    res.json({ 
      message: 'Medium connected successfully',
      user: userInfo.name 
    });

  } catch (error: any) {
    console.error('Medium connect error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Disconnect channel
channelRoutes.delete('/:channelName', async (req: Request, res: Response) => {
  try {
    const { channelName } = req.params;
    
    await Channel.findOneAndUpdate(
      { name: channelName },
      {
        status: 'disconnected',
        credentials: {},
        accountInfo: {}
      }
    );

    res.json({ message: `${channelName} disconnected` });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get channel stats
channelRoutes.get('/:channelName/stats', async (req: Request, res: Response) => {
  try {
    const channel = await Channel.findOne({ name: req.params.channelName });
    
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    res.json({
      name: channel.name,
      status: channel.status,
      stats: channel.stats,
      lastError: channel.error
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// List GMB locations for selection
channelRoutes.get('/gmb/locations', async (req: Request, res: Response) => {
  try {
    const channel = await Channel.findOne({ name: 'gmb' });
    
    if (!channel || channel.status !== 'connected') {
      return res.status(400).json({ error: 'GMB channel not connected' });
    }

    const credentials = {
      accessToken: decrypt(channel.credentials.accessToken || ''),
      refreshToken: decrypt(channel.credentials.refreshToken || '')
    };

    const adapter = new GMBAdapter();
    const locations = await adapter.listLocations(credentials);

    res.json({
      locations,
      selectedLocationId: channel.settings?.selectedLocationId
    });

  } catch (error: any) {
    console.error('Failed to list GMB locations:', error);
    
    // Check for rate limit error
    if (error.message?.includes('Quota exceeded') || error.code === 429) {
      return res.status(429).json({ 
        error: 'Rate limit exceeded. Please wait 1-2 minutes before trying again.',
        retryAfter: 60
      });
    }
    
    res.status(500).json({ error: error.message });
  }
});

// Select a GMB location for posting
channelRoutes.put('/gmb/location', async (req: Request, res: Response) => {
  try {
    const { locationId, locationName } = req.body;

    if (!locationId) {
      return res.status(400).json({ error: 'locationId is required' });
    }

    const channel = await Channel.findOneAndUpdate(
      { name: 'gmb' },
      {
        settings: {
          selectedLocationId: locationId,
          selectedLocationName: locationName
        }
      },
      { new: true }
    );

    if (!channel) {
      return res.status(404).json({ error: 'GMB channel not found' });
    }

    res.json({
      message: 'Location selected',
      selectedLocationId: locationId,
      selectedLocationName: locationName
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
