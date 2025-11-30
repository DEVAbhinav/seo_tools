import { Job } from 'bullmq';
import { DistributionJob, AnalyticsSnapshot, Channel } from '../../db/models.js';
import { getAdapter } from '../../adapters/AdapterFactory.js';

export async function processAnalyticsJob(job: Job) {
  const { jobId, channel } = job.data;

  console.log(`Fetching analytics for job: ${jobId}, channel: ${channel}`);

  try {
    const distJob = await DistributionJob.findById(jobId);
    if (!distJob || !distJob.result?.externalId) {
      throw new Error('Job not found or no external ID');
    }

    const channelDoc = await Channel.findOne({ name: channel });
    if (!channelDoc || channelDoc.status !== 'connected') {
      throw new Error(`Channel ${channel} is not connected`);
    }

    const adapter = getAdapter(channel as any);
    const metrics = await adapter.getMetrics(
      distJob.result.externalId, 
      channelDoc.credentials
    );

    // Calculate derived metrics
    const ctr = metrics.impressions > 0 
      ? (metrics.clicks / metrics.impressions) * 100 
      : 0;
    const engagementRate = metrics.views > 0 
      ? ((metrics.likes + metrics.comments + metrics.shares) / metrics.views) * 100 
      : 0;

    // Create snapshot
    const snapshot = new AnalyticsSnapshot({
      blog: distJob.blog,
      job: distJob._id,
      channel,
      metrics,
      calculated: { ctr, engagementRate },
      snapshotAt: new Date()
    });
    await snapshot.save();

    return { success: true, metrics };

  } catch (error: any) {
    console.error(`Analytics fetch failed for job ${jobId}:`, error.message);
    throw error;
  }
}
