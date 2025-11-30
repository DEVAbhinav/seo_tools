import { Router, Request, Response } from 'express';
import { Distribution, DistributionJob, Blog } from '../../db/models.js';
import { createDistribution, retryDistribution, cancelDistribution, updateDistributionDraft, publishDistribution } from '../../services/distribution.js';

export const distributionRoutes = Router();

// Create a new distribution
distributionRoutes.post('/', async (req: Request, res: Response) => {
  try {
    const { blogId, channels, schedule, customContent, draft } = req.body;

    if (!blogId || !channels || channels.length === 0) {
      return res.status(400).json({
        error: 'blogId and at least one channel are required'
      });
    }

    const result = await createDistribution({
      blogId,
      channels,
      schedule: schedule || { type: 'immediate' },
      customContent,
      draft
    });

    res.status(201).json(result);

  } catch (error: any) {
    console.error('Distribution creation error:', error);
    res.status(500).json({ error: error.message });
  }
});

// List distributions
distributionRoutes.get('/', async (req: Request, res: Response) => {
  try {
    const { status, limit = 50, skip = 0 } = req.query;

    const query: any = {};
    if (status) query.status = status;

    const distributions = await Distribution.find(query)
      .populate('blog', 'title url')
      .sort({ createdAt: -1 })
      .skip(Number(skip))
      .limit(Number(limit));

    // Fetch jobs for each distribution
    const distributionsWithJobs = await Promise.all(
      distributions.map(async (dist) => {
        const jobs = await DistributionJob.find({ distribution: dist._id });
        return {
          ...dist.toObject(),
          jobs: jobs.map(job => ({
            _id: job._id,
            channel: job.channel,
            status: job.status,
            result: job.result,
            postedAt: job.postedAt
          }))
        };
      })
    );

    const total = await Distribution.countDocuments(query);

    res.json({ distributions: distributionsWithJobs, total });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get distribution details with jobs
distributionRoutes.get('/:distributionId', async (req: Request, res: Response) => {
  try {
    const distribution = await Distribution.findById(req.params.distributionId)
      .populate('blog');

    if (!distribution) {
      return res.status(404).json({ error: 'Distribution not found' });
    }

    const jobs = await DistributionJob.find({
      distribution: distribution._id
    }).sort({ channel: 1 });

    res.json({ distribution, jobs });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Retry failed distribution
distributionRoutes.post('/:distributionId/retry', async (req: Request, res: Response) => {
  try {
    const result = await retryDistribution(req.params.distributionId);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Cancel distribution
distributionRoutes.delete('/:distributionId', async (req: Request, res: Response) => {
  try {
    const result = await cancelDistribution(req.params.distributionId);
    res.json({ message: 'Distribution cancelled', distribution: result });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Pause distribution
distributionRoutes.post('/:distributionId/pause', async (req: Request, res: Response) => {
  try {
    const distribution = await Distribution.findById(req.params.distributionId);
    if (!distribution) {
      return res.status(404).json({ error: 'Distribution not found' });
    }

    distribution.status = 'pending'; // Paused state
    await distribution.save();

    // Mark queued jobs as paused
    await DistributionJob.updateMany(
      { distribution: distribution._id, status: 'queued' },
      { status: 'cancelled' }
    );

    res.json({ message: 'Distribution paused', distribution });

  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Resume distribution
distributionRoutes.post('/:distributionId/resume', async (req: Request, res: Response) => {
  try {
    const result = await retryDistribution(req.params.distributionId);
    res.json({ message: 'Distribution resumed', ...result });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update draft content
distributionRoutes.put('/:distributionId/content', async (req: Request, res: Response) => {
  try {
    const { updates } = req.body;
    if (!updates || !Array.isArray(updates)) {
      return res.status(400).json({ error: 'updates array is required' });
    }
    const result = await updateDistributionDraft(req.params.distributionId, updates);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Publish draft
distributionRoutes.post('/:distributionId/publish', async (req: Request, res: Response) => {
  try {
    const result = await publishDistribution(req.params.distributionId);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});
