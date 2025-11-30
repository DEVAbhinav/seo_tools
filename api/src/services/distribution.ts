import { Blog, Distribution, DistributionJob, Channel, ChannelName, IDistributionJob } from '../db/models.js';
import { getAdapter } from '../adapters/AdapterFactory.js';
import { addDistributionJob } from '../jobs/queues.js';
import { emitEvent } from '../server.js';

export interface CreateDistributionInput {
  blogId: string;
  channels: ChannelName[];
  schedule: {
    type: 'immediate' | 'scheduled' | 'recurring';
    scheduledAt?: Date;
    timezone?: string;
    recurring?: {
      frequency: 'weekly' | 'biweekly' | 'monthly';
    };
  };
  customContent?: Record<ChannelName, { title?: string; body?: string }>;
  draft?: boolean;
}

export async function createDistribution(input: CreateDistributionInput) {
  const { blogId, channels, schedule, customContent, draft = false } = input;

  // Get blog
  const blog = await Blog.findById(blogId);
  if (!blog) {
    throw new Error('Blog not found');
  }

  // Verify channels are connected
  const connectedChannels = await Channel.find({
    name: { $in: channels },
    status: 'connected'
  });

  if (connectedChannels.length === 0) {
    throw new Error('No connected channels selected');
  }

  const connectedChannelNames = connectedChannels.map(c => c.name);

  // Create distribution
  const distribution = new Distribution({
    blog: blog._id,
    status: draft ? 'draft' : 'pending',
    channels: channels.map(ch => ({
      name: ch,
      enabled: connectedChannelNames.includes(ch),
      customContent: customContent?.[ch]
    })),
    schedule: {
      type: schedule.type,
      scheduledAt: schedule.scheduledAt,
      timezone: schedule.timezone || 'Asia/Kolkata',
      recurring: schedule.recurring
    },
    metrics: {
      totalReach: 0,
      totalEngagement: 0
    }
  });
  await distribution.save();

  // Create jobs for each enabled channel (queued or draft)
  const jobs: any[] = [];

  for (const channel of connectedChannels) {
    const adapter = getAdapter(channel.name as ChannelName);

    // Format content for this channel
    const formattedContent = adapter.formatContent({
      title: customContent?.[channel.name as ChannelName]?.title || blog.title,
      description: blog.description,
      bodyText: customContent?.[channel.name as ChannelName]?.body || blog.bodyText,
      images: blog.images,
      metadata: blog.metadata,
      url: blog.url
    });

    // Validate content
    const validation = adapter.validateContent(formattedContent);
    if (!validation.valid) {
      console.warn(`Content validation failed for ${channel.name}:`, validation.errors);
    }

    // Create job
    const job = new DistributionJob({
      distribution: distribution._id,
      blog: blog._id,
      channel: channel.name,
      status: draft ? 'queued' : 'queued', // We keep it queued but won't process if draft
      formattedContent,
      scheduledAt: schedule.scheduledAt,
      retry: {
        attempts: 0,
        maxAttempts: 3
      }
    });
    await job.save();
    jobs.push(job);
  }

  // If draft, stop here
  if (draft) {
    return {
      distribution,
      jobs,
      message: `Distribution draft created with ${jobs.length} channel(s)`
    };
  }

  // Queue jobs if not draft
  const delay = schedule.type === 'scheduled' && schedule.scheduledAt
    ? new Date(schedule.scheduledAt).getTime() - Date.now()
    : 0;

  for (const job of jobs) {
    await addDistributionJob({
      distributionId: distribution._id.toString(),
      jobId: job._id.toString(),
      channel: job.channel,
      delay: Math.max(0, delay)
    });
  }

  // Update distribution status
  distribution.status = 'in_progress';
  distribution.startedAt = new Date();
  await distribution.save();

  // Update blog status
  blog.status = 'distributed';
  await blog.save();

  emitEvent('distribution:started', {
    distributionId: distribution._id,
    blogId: blog._id,
    channels: connectedChannelNames
  });

  return {
    distribution,
    jobs,
    message: `Distribution created with ${jobs.length} channel(s)`
  };
}

export async function updateDistributionDraft(
  distributionId: string,
  updates: {
    channel: ChannelName,
    content: { title?: string, body?: string }
  }[]
) {
  const distribution = await Distribution.findById(distributionId);
  if (!distribution) throw new Error('Distribution not found');
  if (distribution.status !== 'draft') throw new Error('Distribution is not in draft status');

  const updatedJobs = [];

  for (const update of updates) {
    const job = await DistributionJob.findOne({
      distribution: distributionId,
      channel: update.channel
    });

    if (job) {
      if (update.content.title) job.formattedContent.title = update.content.title;
      if (update.content.body) job.formattedContent.body = update.content.body;
      await job.save();
      updatedJobs.push(job);
    }
  }

  return { message: 'Draft updated', updatedJobs };
}

export async function publishDistribution(distributionId: string) {
  const distribution = await Distribution.findById(distributionId);
  if (!distribution) throw new Error('Distribution not found');
  if (distribution.status !== 'draft') throw new Error('Distribution is not in draft status');

  const jobs = await DistributionJob.find({ distribution: distributionId });

  // Queue jobs
  const delay = distribution.schedule.type === 'scheduled' && distribution.schedule.scheduledAt
    ? new Date(distribution.schedule.scheduledAt).getTime() - Date.now()
    : 0;

  for (const job of jobs) {
    await addDistributionJob({
      distributionId: distribution._id.toString(),
      jobId: job._id.toString(),
      channel: job.channel,
      delay: Math.max(0, delay)
    });
  }

  // Update statuses
  distribution.status = 'in_progress';
  distribution.startedAt = new Date();
  await distribution.save();

  await Blog.findByIdAndUpdate(distribution.blog, { status: 'distributed' });

  emitEvent('distribution:started', {
    distributionId: distribution._id,
    blogId: distribution.blog,
    channels: jobs.map(j => j.channel)
  });

  return { message: 'Distribution published', distribution };
}

export async function retryDistribution(distributionId: string) {
  const distribution = await Distribution.findById(distributionId);
  if (!distribution) {
    throw new Error('Distribution not found');
  }

  // Find failed jobs
  const failedJobs = await DistributionJob.find({
    distribution: distributionId,
    status: 'failed'
  });

  if (failedJobs.length === 0) {
    throw new Error('No failed jobs to retry');
  }

  // Reset and requeue
  for (const job of failedJobs) {
    job.status = 'queued';
    job.retry.attempts = 0;
    job.retry.lastError = undefined;
    await job.save();

    await addDistributionJob({
      distributionId,
      jobId: job._id.toString(),
      channel: job.channel,
      delay: 0
    });
  }

  distribution.status = 'in_progress';
  await distribution.save();

  return { retriedCount: failedJobs.length };
}

export async function cancelDistribution(distributionId: string) {
  const distribution = await Distribution.findById(distributionId);
  if (!distribution) {
    throw new Error('Distribution not found');
  }

  // Cancel queued jobs
  await DistributionJob.updateMany(
    { distribution: distributionId, status: 'queued' },
    { status: 'cancelled' }
  );

  distribution.status = 'cancelled';
  await distribution.save();

  return distribution;
}
