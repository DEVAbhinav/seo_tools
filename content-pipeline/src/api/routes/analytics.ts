import { Router, Request, Response } from 'express';
import { Distribution, DistributionJob, AnalyticsSnapshot, Blog, Channel } from '../../db/models.js';

export const analyticsRoutes = Router();

// Dashboard summary
analyticsRoutes.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const [
      totalBlogs,
      totalDistributions,
      recentDistributions,
      channelStats,
      topContent
    ] = await Promise.all([
      Blog.countDocuments({ status: { $ne: 'archived' } }),
      Distribution.countDocuments(),
      Distribution.find()
        .populate('blog', 'title url')
        .sort({ createdAt: -1 })
        .limit(10),
      getChannelStats(),
      getTopContent(7)
    ]);

    // Calculate totals
    const successfulJobs = await DistributionJob.countDocuments({ status: 'success' });
    const totalJobs = await DistributionJob.countDocuments();
    const successRate = totalJobs > 0 ? (successfulJobs / totalJobs) * 100 : 100;

    // Get aggregate metrics
    const latestSnapshots = await AnalyticsSnapshot.aggregate([
      { $sort: { snapshotAt: -1 } },
      { $group: {
        _id: '$job',
        latestMetrics: { $first: '$metrics' }
      }},
      { $group: {
        _id: null,
        totalViews: { $sum: '$latestMetrics.views' },
        totalEngagement: { $sum: { 
          $add: ['$latestMetrics.likes', '$latestMetrics.comments', '$latestMetrics.shares'] 
        }},
        totalClicks: { $sum: '$latestMetrics.clicks' }
      }}
    ]);

    const metrics = latestSnapshots[0] || { totalViews: 0, totalEngagement: 0, totalClicks: 0 };

    res.json({
      overview: {
        totalBlogs,
        totalDistributions,
        totalPosts: successfulJobs,
        successRate: Math.round(successRate * 10) / 10
      },
      metrics: {
        totalReach: metrics.totalViews,
        totalEngagement: metrics.totalEngagement,
        totalClicks: metrics.totalClicks
      },
      recentDistributions,
      channelStats,
      topContent
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Blog analytics
analyticsRoutes.get('/blog/:blogId', async (req: Request, res: Response) => {
  try {
    const { blogId } = req.params;
    const { days = 30 } = req.query;

    const blog = await Blog.findById(blogId);
    if (!blog) {
      return res.status(404).json({ error: 'Blog not found' });
    }

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    // Get all jobs for this blog
    const jobs = await DistributionJob.find({ blog: blogId });

    // Get analytics snapshots
    const snapshots = await AnalyticsSnapshot.find({
      blog: blogId,
      snapshotAt: { $gte: startDate }
    }).sort({ snapshotAt: 1 });

    // Aggregate by channel
    const byChannel: Record<string, any> = {};
    for (const job of jobs) {
      const channelSnapshots = snapshots.filter(
        s => s.job.toString() === job._id.toString()
      );
      const latest = channelSnapshots[channelSnapshots.length - 1];
      
      byChannel[job.channel] = {
        status: job.status,
        postedAt: job.postedAt,
        externalUrl: job.result?.url,
        metrics: latest?.metrics || { views: 0, likes: 0, comments: 0, shares: 0, clicks: 0 }
      };
    }

    res.json({
      blog: {
        id: blog._id,
        title: blog.title,
        url: blog.url
      },
      channels: byChannel,
      timeline: snapshots
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Channel analytics
analyticsRoutes.get('/channel/:channelName', async (req: Request, res: Response) => {
  try {
    const { channelName } = req.params;
    const { days = 30 } = req.query;

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - Number(days));

    const channel = await Channel.findOne({ name: channelName });
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found' });
    }

    // Get jobs for this channel
    const jobs = await DistributionJob.find({ 
      channel: channelName,
      postedAt: { $gte: startDate }
    }).populate('blog', 'title url');

    // Get snapshots
    const snapshots = await AnalyticsSnapshot.find({
      channel: channelName,
      snapshotAt: { $gte: startDate }
    }).sort({ snapshotAt: 1 });

    // Aggregate totals
    const totals = snapshots.reduce((acc, s) => ({
      views: acc.views + s.metrics.views,
      likes: acc.likes + s.metrics.likes,
      comments: acc.comments + s.metrics.comments,
      shares: acc.shares + s.metrics.shares,
      clicks: acc.clicks + s.metrics.clicks
    }), { views: 0, likes: 0, comments: 0, shares: 0, clicks: 0 });

    res.json({
      channel: {
        name: channel.name,
        status: channel.status,
        stats: channel.stats
      },
      posts: jobs,
      totals,
      timeline: snapshots
    });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Helper: Get channel stats
async function getChannelStats() {
  const channels = await Channel.find();
  const stats: Record<string, any> = {};

  for (const channel of channels) {
    const successCount = await DistributionJob.countDocuments({ 
      channel: channel.name, 
      status: 'success' 
    });
    const totalCount = await DistributionJob.countDocuments({ 
      channel: channel.name 
    });

    stats[channel.name] = {
      status: channel.status,
      totalPosts: successCount,
      successRate: totalCount > 0 ? Math.round((successCount / totalCount) * 100) : 100,
      lastPostAt: channel.stats?.lastPostAt
    };
  }

  return stats;
}

// Helper: Get top performing content
async function getTopContent(days: number) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  const result = await AnalyticsSnapshot.aggregate([
    { $match: { snapshotAt: { $gte: startDate } } },
    { $sort: { snapshotAt: -1 } },
    { $group: {
      _id: '$blog',
      totalViews: { $sum: '$metrics.views' },
      totalEngagement: { $sum: { 
        $add: ['$metrics.likes', '$metrics.comments', '$metrics.shares'] 
      }}
    }},
    { $sort: { totalViews: -1 } },
    { $limit: 5 },
    { $lookup: {
      from: 'blogs',
      localField: '_id',
      foreignField: '_id',
      as: 'blog'
    }},
    { $unwind: '$blog' },
    { $project: {
      _id: 1,
      title: '$blog.title',
      url: '$blog.url',
      totalViews: 1,
      totalEngagement: 1
    }}
  ]);

  return result;
}
