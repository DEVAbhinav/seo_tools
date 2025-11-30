import express from 'express';
import cors from 'cors';
import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import dotenv from 'dotenv';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { mockStore, generateId, MockBlog, MockDistribution } from './db/mock-store.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

// Socket.io setup
const io = new SocketIOServer(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3001',
    methods: ['GET', 'POST']
  }
});

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3001',
  credentials: true
}));
app.use(express.json());

// Helper to emit events
function emitEvent(event: string, data: any) {
  io.emit(event, data);
}

// ============================================
// BLOG ROUTES
// ============================================

app.get('/api/v1/blogs', (req, res) => {
  const blogs = mockStore.getAllBlogs();
  res.json(blogs);
});

app.get('/api/v1/blogs/:id', (req, res) => {
  const blog = mockStore.getBlog(req.params.id);
  if (!blog) {
    return res.status(404).json({ error: 'Blog not found' });
  }
  res.json(blog);
});

app.post('/api/v1/blogs', (req, res) => {
  const { url } = req.body;
  if (!url) {
    return res.status(400).json({ error: 'URL is required' });
  }
  const blog = mockStore.createBlog(url);
  console.log(`📝 Created blog: ${blog._id} - ${url}`);
  res.status(201).json(blog);
});

app.post('/api/v1/blogs/:id/scrape', async (req, res) => {
  const blog = mockStore.getBlog(req.params.id);
  if (!blog) {
    return res.status(404).json({ error: 'Blog not found' });
  }

  try {
    console.log(`🔍 Scraping: ${blog.url}`);
    
    const response = await axios.get(blog.url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; ContentPipeline/1.0)',
      },
      timeout: 10000,
    });

    const $ = cheerio.load(response.data);

    // Extract content
    const title = $('title').text() || $('h1').first().text() || 'Untitled';
    const metaDescription = $('meta[name="description"]').attr('content') || '';
    const ogImage = $('meta[property="og:image"]').attr('content') || '';
    
    // Get main content
    const paragraphs: string[] = [];
    $('article p, .post-content p, .entry-content p, main p').each((_, el) => {
      const text = $(el).text().trim();
      if (text.length > 20) {
        paragraphs.push(text);
      }
    });

    // If no paragraphs found, try body
    if (paragraphs.length === 0) {
      $('p').each((_, el) => {
        const text = $(el).text().trim();
        if (text.length > 20) {
          paragraphs.push(text);
        }
      });
    }

    const headings: string[] = [];
    $('h1, h2, h3').each((_, el) => {
      const text = $(el).text().trim();
      if (text) headings.push(text);
    });

    const images: string[] = [];
    $('article img, .post-content img, main img').each((_, el) => {
      const src = $(el).attr('src');
      if (src && !src.includes('avatar') && !src.includes('logo')) {
        images.push(src);
      }
    });

    const updatedBlog = mockStore.updateBlog(blog._id, {
      title: title.substring(0, 200),
      excerpt: metaDescription || paragraphs[0]?.substring(0, 300) || '',
      featuredImage: ogImage || images[0] || '',
      content: {
        raw: response.data,
        markdown: paragraphs.join('\n\n'),
        structured: {
          headings,
          paragraphs,
          images,
        },
      },
      status: 'ready',
      scrapedAt: new Date(),
    });

    console.log(`✅ Scraped: "${title}" - ${paragraphs.length} paragraphs`);
    res.json(updatedBlog);
  } catch (error: any) {
    console.error(`❌ Scrape failed: ${error.message}`);
    res.status(500).json({ error: `Failed to scrape: ${error.message}` });
  }
});

app.patch('/api/v1/blogs/:id', (req, res) => {
  const blog = mockStore.updateBlog(req.params.id, req.body);
  if (!blog) {
    return res.status(404).json({ error: 'Blog not found' });
  }
  res.json(blog);
});

app.delete('/api/v1/blogs/:id', (req, res) => {
  const deleted = mockStore.deleteBlog(req.params.id);
  if (!deleted) {
    return res.status(404).json({ error: 'Blog not found' });
  }
  res.json({ success: true });
});

// ============================================
// CHANNEL ROUTES
// ============================================

app.get('/api/v1/channels', (req, res) => {
  const channels = mockStore.getAllChannels();
  res.json(channels);
});

app.get('/api/v1/channels/:name/connect', (req, res) => {
  const { name } = req.params;
  
  // For testing, just mark as connected
  if (name === 'medium') {
    return res.json({ message: 'Use POST with token for Medium' });
  }
  
  // Mock OAuth - in real implementation, this would redirect to OAuth provider
  console.log(`🔗 Mock connecting channel: ${name}`);
  
  const channel = mockStore.updateChannel(name, {
    status: 'connected',
    config: { mockAuth: true, connectedAt: new Date().toISOString() },
  });
  
  if (channel) {
    res.json({ success: true, channel });
  } else {
    res.status(404).json({ error: 'Channel not found' });
  }
});

app.post('/api/v1/channels/medium/connect', (req, res) => {
  const { token } = req.body;
  
  if (!token) {
    return res.status(400).json({ error: 'Token is required' });
  }
  
  console.log(`🔗 Connecting Medium with token: ${token.substring(0, 10)}...`);
  
  const channel = mockStore.updateChannel('medium', {
    status: 'connected',
    config: { token, connectedAt: new Date().toISOString() },
  });
  
  res.json({ success: true, channel });
});

app.post('/api/v1/channels/:name/disconnect', (req, res) => {
  const { name } = req.params;
  
  const channel = mockStore.updateChannel(name, {
    status: 'disconnected',
    config: {},
  });
  
  if (channel) {
    console.log(`🔌 Disconnected channel: ${name}`);
    res.json({ success: true });
  } else {
    res.status(404).json({ error: 'Channel not found' });
  }
});

app.get('/api/v1/channels/:name/stats', (req, res) => {
  const channel = mockStore.getChannel(req.params.name);
  if (!channel) {
    return res.status(404).json({ error: 'Channel not found' });
  }
  res.json(channel.stats);
});

// ============================================
// DISTRIBUTION ROUTES
// ============================================

app.get('/api/v1/distributions', (req, res) => {
  const distributions = mockStore.getAllDistributions();
  
  // Populate blog data
  const populated = distributions.map(d => ({
    ...d,
    blog: mockStore.getBlog(d.blog) || { _id: d.blog, title: 'Unknown', url: '' },
  }));
  
  res.json(populated);
});

app.get('/api/v1/distributions/:id', (req, res) => {
  const dist = mockStore.getDistribution(req.params.id);
  if (!dist) {
    return res.status(404).json({ error: 'Distribution not found' });
  }
  
  res.json({
    ...dist,
    blog: mockStore.getBlog(dist.blog) || { _id: dist.blog, title: 'Unknown', url: '' },
  });
});

app.post('/api/v1/distributions', async (req, res) => {
  const { blogId, channels, schedule } = req.body;

  if (!blogId || !channels || channels.length === 0) {
    return res.status(400).json({ error: 'blogId and channels are required' });
  }

  const blog = mockStore.getBlog(blogId);
  if (!blog) {
    return res.status(404).json({ error: 'Blog not found' });
  }

  // Check that requested channels are connected
  const connectedChannels = channels.filter((name: string) => {
    const channel = mockStore.getChannel(name);
    return channel?.status === 'connected';
  });

  if (connectedChannels.length === 0) {
    return res.status(400).json({ error: 'No connected channels selected' });
  }

  // Create distribution
  const distribution = mockStore.createDistribution(blogId, connectedChannels, schedule);
  console.log(`📤 Created distribution: ${distribution._id} for ${connectedChannels.length} channels`);

  // Create jobs for each channel
  for (const channelName of connectedChannels) {
    mockStore.createJob(distribution._id, blogId, channelName);
  }

  // Process jobs (mock publishing)
  processDistribution(distribution._id, blog);

  res.status(201).json({
    ...distribution,
    blog,
  });
});

// Mock distribution processing
async function processDistribution(distId: string, blog: MockBlog) {
  const dist = mockStore.getDistribution(distId);
  if (!dist) return;

  mockStore.updateDistribution(distId, { status: 'processing' });
  emitEvent('distribution:update', { id: distId, status: 'processing' });

  console.log(`⚙️ Processing distribution: ${distId}`);

  let successCount = 0;
  let failCount = 0;

  for (const job of dist.jobs) {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    const channel = mockStore.getChannel(job.channel);
    console.log(`📢 Mock posting to ${job.channel}: "${blog.title}"`);

    // Mock success (90% success rate for testing)
    const success = Math.random() > 0.1;

    if (success) {
      const mockPostId = `${job.channel}_${Date.now()}`;
      const mockUrl = getMockPostUrl(job.channel, mockPostId);

      mockStore.updateJob(job._id, {
        status: 'success',
        attempts: 1,
        postedAt: new Date(),
        result: {
          externalId: mockPostId,
          url: mockUrl,
        },
      });

      // Update channel stats
      if (channel) {
        mockStore.updateChannel(job.channel, {
          stats: {
            totalPosts: (channel.stats.totalPosts || 0) + 1,
            lastPostAt: new Date(),
            successRate: channel.stats.successRate,
          },
        });
      }

      console.log(`  ✅ Success: ${mockUrl}`);
      successCount++;
    } else {
      mockStore.updateJob(job._id, {
        status: 'failed',
        attempts: 1,
        result: {
          error: 'Mock failure for testing',
        },
      });
      console.log(`  ❌ Failed (mock)`);
      failCount++;
    }

    emitEvent('job:update', { id: job._id, status: success ? 'success' : 'failed' });
  }

  // Update distribution status
  let finalStatus: 'completed' | 'partial' | 'failed';
  if (failCount === 0) {
    finalStatus = 'completed';
  } else if (successCount > 0) {
    finalStatus = 'partial';
  } else {
    finalStatus = 'failed';
  }

  mockStore.updateDistribution(distId, { status: finalStatus });
  mockStore.updateBlog(blog._id, { status: 'distributed' });
  
  emitEvent('distribution:update', { id: distId, status: finalStatus });
  console.log(`📊 Distribution ${distId} ${finalStatus}: ${successCount} success, ${failCount} failed`);
}

function getMockPostUrl(channel: string, postId: string): string {
  const urls: Record<string, string> = {
    gmb: `https://business.google.com/posts/${postId}`,
    facebook: `https://facebook.com/posts/${postId}`,
    medium: `https://medium.com/@user/${postId}`,
    youtube: `https://youtube.com/post/${postId}`,
  };
  return urls[channel] || `https://example.com/${channel}/${postId}`;
}

app.post('/api/v1/distributions/:id/retry', async (req, res) => {
  const dist = mockStore.getDistribution(req.params.id);
  if (!dist) {
    return res.status(404).json({ error: 'Distribution not found' });
  }

  const blog = mockStore.getBlog(dist.blog);
  if (!blog) {
    return res.status(404).json({ error: 'Blog not found' });
  }

  // Reset failed jobs
  for (const job of dist.jobs) {
    if (job.status === 'failed') {
      mockStore.updateJob(job._id, { status: 'pending', attempts: 0 });
    }
  }

  mockStore.updateDistribution(dist._id, { status: 'pending' });

  // Re-process
  processDistribution(dist._id, blog);

  res.json({ success: true, message: 'Retry initiated' });
});

app.post('/api/v1/distributions/:id/cancel', (req, res) => {
  const dist = mockStore.getDistribution(req.params.id);
  if (!dist) {
    return res.status(404).json({ error: 'Distribution not found' });
  }

  // Cancel pending jobs
  for (const job of dist.jobs) {
    if (job.status === 'pending') {
      mockStore.updateJob(job._id, { status: 'failed', result: { error: 'Cancelled by user' } });
    }
  }

  mockStore.updateDistribution(dist._id, { status: 'failed' });
  res.json({ success: true });
});

// ============================================
// ANALYTICS ROUTES
// ============================================

app.get('/api/v1/analytics/dashboard', (req, res) => {
  const blogs = mockStore.getAllBlogs();
  const distributions = mockStore.getAllDistributions();
  const channels = mockStore.getAllChannels();

  // Calculate stats
  let totalJobs = 0;
  let successfulJobs = 0;

  for (const dist of distributions) {
    for (const job of dist.jobs) {
      totalJobs++;
      if (job.status === 'success') successfulJobs++;
    }
  }

  const channelStats: Record<string, any> = {};
  for (const channel of channels) {
    channelStats[channel.name] = {
      status: channel.status,
      totalPosts: channel.stats.totalPosts,
      successRate: channel.stats.successRate,
      lastPostAt: channel.stats.lastPostAt,
    };
  }

  res.json({
    overview: {
      totalBlogs: blogs.filter(b => b.status !== 'archived').length,
      totalDistributions: distributions.length,
      totalPosts: successfulJobs,
      successRate: totalJobs > 0 ? Math.round((successfulJobs / totalJobs) * 100) : 100,
    },
    metrics: {
      totalReach: successfulJobs * 150, // Mock metrics
      totalEngagement: successfulJobs * 25,
      totalClicks: successfulJobs * 10,
    },
    recentDistributions: distributions.slice(0, 10).map(d => ({
      ...d,
      blog: mockStore.getBlog(d.blog) || { _id: d.blog, title: 'Unknown', url: '' },
    })),
    channelStats,
    topContent: blogs
      .filter(b => b.status === 'distributed')
      .slice(0, 5)
      .map(b => ({
        _id: b._id,
        title: b.title,
        url: b.url,
        totalViews: Math.floor(Math.random() * 1000) + 100,
        totalEngagement: Math.floor(Math.random() * 100) + 10,
      })),
  });
});

app.get('/api/v1/analytics/blog/:blogId', (req, res) => {
  const blog = mockStore.getBlog(req.params.blogId);
  if (!blog) {
    return res.status(404).json({ error: 'Blog not found' });
  }

  res.json({
    blog: { id: blog._id, title: blog.title, url: blog.url },
    channels: {},
    timeline: [],
  });
});

app.get('/api/v1/analytics/channel/:channelName', (req, res) => {
  const channel = mockStore.getChannel(req.params.channelName);
  if (!channel) {
    return res.status(404).json({ error: 'Channel not found' });
  }

  res.json({
    channel: {
      name: channel.name,
      status: channel.status,
      stats: channel.stats,
    },
    posts: [],
    totals: { views: 0, likes: 0, comments: 0, shares: 0, clicks: 0 },
    timeline: [],
  });
});

// ============================================
// SYSTEM ROUTES
// ============================================

app.get('/api/v1/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    mode: 'mock',
    message: 'Running in mock mode (no MongoDB required)'
  });
});

app.get('/api/v1/config', (req, res) => {
  res.json({
    defaultScheduleDelay: 0,
    retryAttempts: 3,
    analyticsRefreshInterval: 3600000,
  });
});

app.put('/api/v1/config', (req, res) => {
  // In mock mode, just acknowledge
  res.json({ success: true, ...req.body });
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('🔌 Client connected:', socket.id);
  
  socket.on('disconnect', () => {
    console.log('🔌 Client disconnected:', socket.id);
  });
});

// Start server
const PORT = process.env.PORT || 4000;

server.listen(PORT, () => {
  console.log('');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('  🚀 Content Pipeline API (Mock Mode)');
  console.log('═══════════════════════════════════════════════════════════');
  console.log(`  ✅ Server running on http://localhost:${PORT}`);
  console.log('  ✅ No MongoDB or Redis required');
  console.log('  ✅ Mock publishing enabled (simulates real channel posts)');
  console.log('');
  console.log('  📋 Test Steps:');
  console.log('     1. Open http://localhost:3001 (frontend)');
  console.log('     2. Go to Channels → Connect any channel');
  console.log('     3. Go to Content → Add a blog URL');
  console.log('     4. Click "Distribute" to test the flow');
  console.log('═══════════════════════════════════════════════════════════');
  console.log('');
});
